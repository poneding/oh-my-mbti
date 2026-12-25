export const axes = ['EI', 'SN', 'TF', 'JP'] as const
export type Axis = typeof axes[number]

export const typeCodes = ['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP'] as const
export type TypeCode = typeof typeCodes[number]
