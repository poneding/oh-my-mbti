package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"mime"
	"net"
	"net/http"
	"os"
	"os/signal"
	"regexp"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

//go:embed schema.sql
var schema string

const cookieName = "omm_session"
const sessionLifetime = 30 * 24 * time.Hour
const shareLifetime = 30 * 24 * time.Hour

var usernameRE = regexp.MustCompile(`^[a-z0-9_-]{3,32}$`)
var uuidRE = regexp.MustCompile(`^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$`)
var typeRE = regexp.MustCompile(`^[EI][SN][TF][JP]$`)

type server struct {
	db          *pgxpool.Pool
	origin      string
	secure      bool
	trustProxy  bool
	dummyHash   []byte
	mu          sync.Mutex
	rateLimits  map[string]quota
	nextCleanup time.Time
}

type quota struct {
	count   int
	expires time.Time
}

func newID() string {
	var bytes [16]byte
	rand.Read(bytes[:])
	bytes[6] = (bytes[6] & 0x0f) | 0x40
	bytes[8] = (bytes[8] & 0x3f) | 0x80
	value := hex.EncodeToString(bytes[:])
	return value[:8] + "-" + value[8:12] + "-" + value[12:16] + "-" + value[16:20] + "-" + value[20:]
}

func digest(raw string) []byte {
	sum := sha256.Sum256([]byte(raw))
	return sum[:]
}

func reply(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(data)
}

func problem(w http.ResponseWriter, status int, message string) {
	reply(w, status, map[string]string{"message": message})
}

func serverProblem(w http.ResponseWriter, err error) {
	slog.Error("database operation failed", "error_type", fmt.Sprintf("%T", err))
	problem(w, http.StatusServiceUnavailable, "服务暂时不可用，请稍后重试。")
}

func parse(w http.ResponseWriter, r *http.Request, dst any, limit int64) bool {
	contentType, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if contentType != "application/json" {
		problem(w, http.StatusUnsupportedMediaType, "请求须使用 JSON。")
		return false
	}
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, limit))
	decoder.DisallowUnknownFields()
	var extra any
	if err := decoder.Decode(dst); err != nil || decoder.Decode(&extra) != io.EOF {
		problem(w, http.StatusBadRequest, "请求格式不正确或超出大小限制。")
		return false
	}
	return true
}

func (s *server) allowed(w http.ResponseWriter, r *http.Request, action string, maximum int) bool {
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	if s.trustProxy {
		if candidate := r.Header.Get("X-Real-IP"); net.ParseIP(candidate) != nil {
			ip = candidate
		}
	}
	now := time.Now()
	s.mu.Lock()
	defer s.mu.Unlock()
	if now.After(s.nextCleanup) {
		for key, entry := range s.rateLimits {
			if now.After(entry.expires) {
				delete(s.rateLimits, key)
			}
		}
		s.nextCleanup = now.Add(time.Minute)
	}
	key := action + ":" + ip
	entry := s.rateLimits[key]
	if (entry.count == 0 && len(s.rateLimits) >= 10000) || (entry.count >= maximum && now.Before(entry.expires)) {
		w.Header().Set("Retry-After", "60")
		problem(w, http.StatusTooManyRequests, "请求过于频繁，请稍后重试。")
		return false
	}
	if now.After(entry.expires) {
		entry = quota{expires: now.Add(time.Minute)}
	}
	entry.count++
	s.rateLimits[key] = entry
	return true
}

func (s *server) router() http.Handler {
	router := http.NewServeMux()
	router.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		if err := s.db.Ping(r.Context()); err != nil {
			serverProblem(w, err)
			return
		}
		reply(w, http.StatusOK, map[string]bool{"ok": true})
	})
	router.HandleFunc("GET /api/account", s.currentAccount)
	router.HandleFunc("POST /api/register", s.register)
	router.HandleFunc("POST /api/login", s.login)
	router.HandleFunc("POST /api/logout", s.logout)
	router.HandleFunc("DELETE /api/account", s.deleteAccount)
	router.HandleFunc("GET /api/backup", s.getBackup)
	router.HandleFunc("PUT /api/backup", s.putBackup)
	router.HandleFunc("POST /api/shares", s.createShare)
	router.HandleFunc("GET /api/shares/{id}", s.getShare)
	router.HandleFunc("DELETE /api/shares/{id}", s.deleteShare)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			if (r.Header.Get("Origin") != "" && r.Header.Get("Origin") != s.origin) ||
				r.Header.Get("Sec-Fetch-Site") == "cross-site" {
				problem(w, http.StatusForbidden, "请求来源不受信任。")
				return
			}
		}
		router.ServeHTTP(w, r)
	})
}

func (s *server) setCookie(w http.ResponseWriter, session string, age int) {
	http.SetCookie(w, &http.Cookie{
		Name: cookieName, Value: session, Path: "/api", HttpOnly: true,
		SameSite: http.SameSiteStrictMode, Secure: s.secure, MaxAge: age,
	})
}

func (s *server) authenticate(r *http.Request) (id, username string, err error) {
	cookie, err := r.Cookie(cookieName)
	if errors.Is(err, http.ErrNoCookie) {
		return "", "", nil
	}
	if err != nil {
		return "", "", err
	}
	err = s.db.QueryRow(r.Context(), `
		SELECT a.id::text, a.username FROM accounts a JOIN sessions s ON s.account_id = a.id
		WHERE s.token_hash = $1 AND s.expires_at > now()`, digest(cookie.Value)).Scan(&id, &username)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", "", nil
	}
	return id, username, err
}

func (s *server) currentAccount(w http.ResponseWriter, r *http.Request) {
	id, username, err := s.authenticate(r)
	if err != nil {
		serverProblem(w, err)
	} else if id == "" {
		reply(w, http.StatusOK, nil)
	} else {
		reply(w, http.StatusOK, map[string]string{"username": username})
	}
}

type credentials struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

func readCredentials(w http.ResponseWriter, r *http.Request) (credentials, bool) {
	var values credentials
	if !parse(w, r, &values, 4096) {
		return values, false
	}
	values.Username = strings.ToLower(strings.TrimSpace(values.Username))
	if !usernameRE.MatchString(values.Username) || len(values.Password) < 12 || len(values.Password) > 72 {
		problem(w, http.StatusBadRequest, "请使用 3–32 位英文用户名和 12–72 字节的密码。")
		return values, false
	}
	return values, true
}

func insertSession(ctx context.Context, tx pgx.Tx, id, token string, expires time.Time) error {
	_, err := tx.Exec(ctx, "INSERT INTO sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)", digest(token), id, expires)
	return err
}

func (s *server) register(w http.ResponseWriter, r *http.Request) {
	if !s.allowed(w, r, "register", 5) {
		return
	}
	values, ok := readCredentials(w, r)
	if !ok {
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(values.Password), bcrypt.DefaultCost)
	if err != nil {
		serverProblem(w, err)
		return
	}
	ctx := r.Context()
	tx, err := s.db.Begin(ctx)
	if err != nil {
		serverProblem(w, err)
		return
	}
	defer tx.Rollback(ctx)
	id, token := newID(), newID()+newID()
	result, err := tx.Exec(ctx, "INSERT INTO accounts(id,username,password_hash) VALUES($1,$2,$3) ON CONFLICT (username) DO NOTHING",
		id, values.Username, hash)
	if err == nil && result.RowsAffected() == 0 {
		problem(w, http.StatusConflict, "用户名已被使用。")
		return
	}
	if err == nil {
		err = insertSession(ctx, tx, id, token, time.Now().Add(sessionLifetime))
	}
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		serverProblem(w, err)
		return
	}
	s.setCookie(w, token, int(sessionLifetime.Seconds()))
	reply(w, http.StatusCreated, map[string]string{"username": values.Username})
}

func (s *server) login(w http.ResponseWriter, r *http.Request) {
	if !s.allowed(w, r, "login", 10) {
		return
	}
	values, ok := readCredentials(w, r)
	if !ok {
		return
	}
	ctx := r.Context()
	var id string
	var hash []byte
	err := s.db.QueryRow(ctx, "SELECT id::text,password_hash FROM accounts WHERE username = $1", values.Username).Scan(&id, &hash)
	if errors.Is(err, pgx.ErrNoRows) {
		hash = s.dummyHash
	} else if err != nil {
		serverProblem(w, err)
		return
	}
	if bcrypt.CompareHashAndPassword(hash, []byte(values.Password)) != nil || id == "" {
		problem(w, http.StatusUnauthorized, "用户名或密码不正确。")
		return
	}
	tx, err := s.db.Begin(ctx)
	if err != nil {
		serverProblem(w, err)
		return
	}
	defer tx.Rollback(ctx)
	if old, cookieErr := r.Cookie(cookieName); cookieErr == nil {
		_, err = tx.Exec(ctx, "DELETE FROM sessions WHERE token_hash=$1", digest(old.Value))
	}
	token := newID() + newID()
	if err == nil {
		err = insertSession(ctx, tx, id, token, time.Now().Add(sessionLifetime))
	}
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		serverProblem(w, err)
		return
	}
	s.setCookie(w, token, int(sessionLifetime.Seconds()))
	reply(w, http.StatusOK, map[string]string{"username": values.Username})
}

func (s *server) logout(w http.ResponseWriter, r *http.Request) {
	var empty struct{}
	if !parse(w, r, &empty, 512) {
		return
	}
	if cookie, err := r.Cookie(cookieName); err == nil {
		if _, err := s.db.Exec(r.Context(), "DELETE FROM sessions WHERE token_hash=$1", digest(cookie.Value)); err != nil {
			serverProblem(w, err)
			return
		}
	}
	s.setCookie(w, "", -1)
	reply(w, http.StatusOK, nil)
}

func (s *server) requireAccount(w http.ResponseWriter, r *http.Request) string {
	id, _, err := s.authenticate(r)
	if err != nil {
		serverProblem(w, err)
	} else if id == "" {
		problem(w, http.StatusUnauthorized, "请先登录。")
	}
	return id
}

func (s *server) deleteAccount(w http.ResponseWriter, r *http.Request) {
	if !s.allowed(w, r, "delete-account", 8) {
		return
	}
	id := s.requireAccount(w, r)
	if id == "" {
		return
	}
	var values struct {
		Password string `json:"password"`
	}
	if !parse(w, r, &values, 4096) {
		return
	}
	ctx := r.Context()
	var hash []byte
	err := s.db.QueryRow(ctx, "SELECT password_hash FROM accounts WHERE id=$1", id).Scan(&hash)
	if err != nil {
		serverProblem(w, err)
		return
	}
	if bcrypt.CompareHashAndPassword(hash, []byte(values.Password)) != nil {
		problem(w, http.StatusUnauthorized, "密码不正确。")
		return
	}
	if _, err := s.db.Exec(ctx, "DELETE FROM accounts WHERE id=$1", id); err != nil {
		serverProblem(w, err)
		return
	}
	s.setCookie(w, "", -1)
	reply(w, http.StatusOK, nil)
}

type backup struct {
	Version   int               `json:"version"`
	Results   []json.RawMessage `json:"results"`
	Journals  []json.RawMessage `json:"journals"`
	Favorites []json.RawMessage `json:"favorites"`
	Profile   json.RawMessage   `json:"profile,omitempty"`
}

func (s *server) getBackup(w http.ResponseWriter, r *http.Request) {
	id := s.requireAccount(w, r)
	if id == "" {
		return
	}
	var snapshot json.RawMessage
	err := s.db.QueryRow(r.Context(), "SELECT data FROM backups WHERE account_id=$1", id).Scan(&snapshot)
	if errors.Is(err, pgx.ErrNoRows) {
		reply(w, http.StatusOK, nil)
	} else if err != nil {
		serverProblem(w, err)
	} else {
		reply(w, http.StatusOK, snapshot)
	}
}

func (s *server) putBackup(w http.ResponseWriter, r *http.Request) {
	id := s.requireAccount(w, r)
	if id == "" {
		return
	}
	var snapshot backup
	if !parse(w, r, &snapshot, 2<<20) {
		return
	}
	if snapshot.Version != 1 || snapshot.Results == nil || snapshot.Journals == nil || snapshot.Favorites == nil {
		problem(w, http.StatusBadRequest, "备份数据缺少必要字段。")
		return
	}
	data, err := json.Marshal(snapshot)
	if err == nil {
		_, err = s.db.Exec(r.Context(), `
			INSERT INTO backups(account_id,data) VALUES($1,$2)
			ON CONFLICT (account_id) DO UPDATE SET data=excluded.data, updated_at=now()`, id, data)
	}
	if err != nil {
		serverProblem(w, err)
		return
	}
	reply(w, http.StatusOK, nil)
}

type dimension struct {
	Axis     string `json:"axis"`
	Positive *int   `json:"positive"`
	Negative *int   `json:"negative"`
	Strength string `json:"strength"`
	Leaning  string `json:"leaning"`
	Answered int    `json:"answered"`
	Total    int    `json:"total"`
}

type sharedReport struct {
	Type         string               `json:"type"`
	Mode         string               `json:"mode"`
	Completeness int                  `json:"completeness"`
	Dimensions   map[string]dimension `json:"dimensions"`
}

func (report sharedReport) valid() bool {
	total := map[string]int{"quick": 10, "standard": 20, "deep": 30}[report.Mode]
	if total == 0 || !typeRE.MatchString(report.Type) || report.Completeness < 0 || report.Completeness > 100 || len(report.Dimensions) != 4 {
		return false
	}
	answered := 0
	for index, axis := range []string{"EI", "SN", "TF", "JP"} {
		d := report.Dimensions[axis]
		if d.Axis != axis || d.Positive == nil || d.Negative == nil || *d.Positive < 0 || *d.Positive > 100 ||
			*d.Positive+*d.Negative != 100 || d.Total != total || d.Answered < (total+1)/2 || d.Answered > total {
			return false
		}
		positive := *d.Positive
		letter, leaning, distance := axis[:1], "", positive-50
		if positive > 50 {
			leaning = letter
		} else if positive < 50 {
			letter, leaning, distance = axis[1:], axis[1:], 50-positive
		}
		strength := "较明显"
		switch {
		case distance <= 5:
			strength = "接近平衡"
		case distance <= 15:
			strength = "轻度"
		case distance <= 30:
			strength = "中度"
		}
		if report.Type[index:index+1] != letter || d.Leaning != leaning || d.Strength != strength {
			return false
		}
		answered += d.Answered
	}
	count := total * 4
	minimum := (count*7 + 9) / 10
	if report.Mode == "deep" {
		minimum = count * 3 / 4
	}
	return answered >= minimum && report.Completeness == (answered*100+count/2)/count
}

func (s *server) createShare(w http.ResponseWriter, r *http.Request) {
	if !s.allowed(w, r, "share", 10) {
		return
	}
	var report sharedReport
	if !parse(w, r, &report, 8192) {
		return
	}
	if !report.valid() {
		problem(w, http.StatusBadRequest, "报告摘要格式不正确。")
		return
	}
	id, secret, expiresAt := newID(), newID(), time.Now().UTC().Add(shareLifetime)
	data, err := json.Marshal(report)
	if err == nil {
		_, err = s.db.Exec(r.Context(), "INSERT INTO shares(id,secret_hash,report,expires_at) VALUES($1,$2,$3,$4)", id, digest(secret), data, expiresAt)
	}
	if err != nil {
		serverProblem(w, err)
		return
	}
	reply(w, http.StatusCreated, map[string]any{"id": id, "secret": secret, "expiresAt": expiresAt})
}

func (s *server) getShare(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var report json.RawMessage
	if !uuidRE.MatchString(id) {
		problem(w, http.StatusNotFound, "找不到这个分享链接。")
		return
	}
	err := s.db.QueryRow(r.Context(), "SELECT report FROM shares WHERE id=$1 AND expires_at > now()", id).Scan(&report)
	if errors.Is(err, pgx.ErrNoRows) {
		problem(w, http.StatusNotFound, "链接已过期、已撤回或不存在。")
	} else if err != nil {
		serverProblem(w, err)
	} else {
		w.Header().Set("X-Robots-Tag", "noindex, nofollow")
		reply(w, http.StatusOK, report)
	}
}

func (s *server) deleteShare(w http.ResponseWriter, r *http.Request) {
	var values struct {
		Secret string `json:"secret"`
	}
	id := r.PathValue("id")
	if !parse(w, r, &values, 4096) {
		return
	}
	if !uuidRE.MatchString(id) || !uuidRE.MatchString(values.Secret) {
		problem(w, http.StatusBadRequest, "撤回凭据格式不正确。")
		return
	}
	ctx := r.Context()
	var stored []byte
	err := s.db.QueryRow(ctx, "SELECT secret_hash FROM shares WHERE id=$1 AND expires_at > now()", id).Scan(&stored)
	if errors.Is(err, pgx.ErrNoRows) {
		reply(w, http.StatusOK, nil)
		return
	}
	if err != nil {
		serverProblem(w, err)
		return
	}
	if subtle.ConstantTimeCompare(stored, digest(values.Secret)) != 1 {
		problem(w, http.StatusForbidden, "撤回凭据不正确。")
		return
	}
	if _, err := s.db.Exec(ctx, "DELETE FROM shares WHERE id=$1", id); err != nil {
		serverProblem(w, err)
		return
	}
	reply(w, http.StatusOK, nil)
}

func (s *server) purgeExpired(ctx context.Context) {
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		operation, cancel := context.WithTimeout(ctx, 15*time.Second)
		for _, table := range []string{"sessions", "shares"} {
			if _, err := s.db.Exec(operation, "DELETE FROM "+table+" WHERE expires_at <= now()"); err != nil {
				slog.Warn("expired records cleanup failed", "table", table)
			}
		}
		cancel()
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	databaseURL := os.Getenv("DATABASE_URL")
	origin := strings.TrimSuffix(os.Getenv("APP_ORIGIN"), "/")
	if (databaseURL == "" && os.Getenv("PGHOST") == "") || origin == "" {
		return errors.New("DATABASE_URL (or PGHOST) and APP_ORIGIN are required")
	}
	db, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		return err
	}
	defer db.Close()
	initCtx, cancel := context.WithTimeout(ctx, 20*time.Second)
	_, err = db.Exec(initCtx, schema)
	cancel()
	if err != nil {
		return err
	}
	dummy, err := bcrypt.GenerateFromPassword([]byte(newID()), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	api := &server{db: db, origin: origin, secure: os.Getenv("COOKIE_SECURE") != "false", trustProxy: os.Getenv("TRUST_PROXY") == "true", dummyHash: dummy, rateLimits: map[string]quota{}}
	go api.purgeExpired(ctx)
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	httpServer := &http.Server{
		Addr: ":" + port, Handler: api.router(), ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout: 15 * time.Second, WriteTimeout: 20 * time.Second, IdleTimeout: time.Minute,
	}
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 8*time.Second)
		defer cancel()
		_ = httpServer.Shutdown(shutdown)
	}()
	slog.Info("API listening", "port", port)
	err = httpServer.ListenAndServe()
	if errors.Is(err, http.ErrServerClosed) {
		return nil
	}
	return err
}

func main() {
	if err := run(); err != nil {
		slog.Error("API startup failed", "error_type", fmt.Sprintf("%T", err))
		os.Exit(1)
	}
}
