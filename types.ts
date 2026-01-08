
export type Term = 'WHOLE_YEAR' | 'TERM_1' | 'TERM_2';

export type PositionType = 'homeroom' | 'dept_leader' | 'dept_deputy' | 'party' | 'union' | 'other' | 'admin';

export interface Position {
  id: string;
  name: string;
  reduction: number; // Periods reduced per week
  type: PositionType;
  homeroomClassId?: string;
}

export interface Teacher {
  id: string;
  name: string;
  departmentId: string;
  positions: Position[];
  baseQuota: number; // Usually 19
}

export interface Department {
  id: string;
  name: string;
}

export interface Subject {
  id: string;
  name: string;
  defaultPeriods: number;
  departmentId: string;
}

export interface ClassGroup {
  id: string;
  name: string;
  grade: number; // 6, 7, 8, 9
}

export interface Assignment {
  id: string;
  teacherId: string;
  subjectId: string;
  classId: string;
  term: Term;
  periodsPerWeek: number;
  note?: string; // New field for notes
}

export interface AppState {
  teachers: Teacher[];
  departments: Department[];
  subjects: Subject[];
  classes: ClassGroup[];
  assignments: Assignment[];
  activeTerm: Term; // The term currently being viewed/edited
}
