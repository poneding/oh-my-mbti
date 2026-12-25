package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestShareValidation(t *testing.T) {
	half := 50
	report := sharedReport{Type: "ESTJ", Mode: "quick", Completeness: 100, Dimensions: map[string]dimension{}}
	for _, axis := range []string{"EI", "SN", "TF", "JP"} {
		report.Dimensions[axis] = dimension{Axis: axis, Positive: &half, Negative: &half, Strength: "接近平衡", Answered: 10, Total: 10}
	}
	if !report.valid() {
		t.Fatal("valid neutral report was rejected")
	}
	report.Type = "ISTJ"
	if report.valid() {
		t.Fatal("noncanonical tie was accepted")
	}
	report.Type = "ESTJ"
	report.Completeness = 20
	if report.valid() {
		t.Fatal("wrong coverage was accepted")
	}
}

func TestMutationRejectsCrossOrigin(t *testing.T) {
	service := &server{origin: "https://mbti.example.test"}
	request := httptest.NewRequest(http.MethodPost, "/api/logout", strings.NewReader("{}"))
	request.Header.Set("Origin", "https://elsewhere.example.test")
	response := httptest.NewRecorder()
	service.router().ServeHTTP(response, request)
	if response.Code != http.StatusForbidden {
		t.Fatalf("got status %d", response.Code)
	}
}

func TestJSONParserRejectsExtraValues(t *testing.T) {
	request := httptest.NewRequest(http.MethodPost, "/api/logout", strings.NewReader("{} {}"))
	request.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()
	var body struct{}
	if parse(response, request, &body, 512) || response.Code != http.StatusBadRequest {
		t.Fatalf("extra values: got status %d", response.Code)
	}
}
