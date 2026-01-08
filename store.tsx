import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppState, Assignment, ClassGroup, Department, Subject, Teacher, Term } from './types';

// Initial Data
const INITIAL_DEPARTMENTS: Department[] = [
  { id: '1', name: 'Tổ Ngữ văn - Xã hội' },
  { id: '2', name: 'Tổ Toán - Tin học' },
  { id: '3', name: 'Tổ KHTN' },
  { id: '4', name: 'Tổ Ngoại ngữ' },
  { id: '5', name: 'Tổ Thể chất - Nghệ thuật' },
];

const INITIAL_SUBJECTS: Subject[] = [
  { id: '1', name: 'Ngữ văn', defaultPeriods: 4, departmentId: '1' },
  { id: '2', name: 'Toán', defaultPeriods: 4, departmentId: '2' },
  { id: '3', name: 'Tiếng Anh', defaultPeriods: 3, departmentId: '4' },
  { id: '4', name: 'KHTN', defaultPeriods: 4, departmentId: '3' },
  { id: '5', name: 'Lịch sử & Địa lí', defaultPeriods: 3, departmentId: '1' },
  { id: '6', name: 'GDCD', defaultPeriods: 1, departmentId: '1' },
  { id: '7', name: 'Tin học', defaultPeriods: 1, departmentId: '2' },
  { id: '8', name: 'Công nghệ', defaultPeriods: 1, departmentId: '3' },
  { id: '9', name: 'GDTC', defaultPeriods: 2, departmentId: '5' },
  { id: '10', name: 'Nghệ thuật (AN)', defaultPeriods: 1, departmentId: '5' },
  { id: '11', name: 'Nghệ thuật (MT)', defaultPeriods: 1, departmentId: '5' },
  { id: '12', name: 'GDĐP', defaultPeriods: 1, departmentId: '5' },
];

const generateClasses = (): ClassGroup[] => {
  const list: ClassGroup[] = [];
  [6, 7, 8, 9].forEach(grade => {
    for (let i = 1; i <= 6; i++) {
      list.push({ id: `${grade}A${i}`, name: `${grade}A${i}`, grade });
    }
  });
  return list;
};

interface TeacherLoad {
  assigned: number; 
  reduction: number; 
  quota: number; 
  balance: number;
  // Specifics
  assignedT1: number;
  assignedT2: number;
  balanceT1: number;
  balanceT2: number;
}

interface StoreContextType extends AppState {
  setTerm: (term: Term) => void;
  // Teachers
  addTeacher: (teacher: Teacher) => void;
  updateTeacher: (teacher: Teacher) => void;
  removeTeacher: (id: string) => void;
  // Assignments
  addAssignment: (assignment: Assignment) => void;
  updateAssignment: (assignment: Assignment) => void;
  removeAssignment: (id: string) => void;
  // Subjects
  addSubject: (subject: Subject) => void;
  updateSubject: (subject: Subject) => void;
  removeSubject: (id: string) => void;
  // Classes
  addClass: (cls: ClassGroup) => void;
  updateClass: (cls: ClassGroup) => void;
  removeClass: (id: string) => void;
  // Departments
  addDepartment: (dept: Department) => void;
  updateDepartment: (dept: Department) => void;
  removeDepartment: (id: string) => void;
  
  // Helpers
  getTeacherLoad: (teacherId: string, term: Term) => TeacherLoad;
  importData: (jsonData: string) => void;
  mergeJsonData: (jsonData: string) => void; // Added merge function
  resetData: () => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppState>(() => {
    const saved = localStorage.getItem('vn_scheduler_v1');
    return saved ? JSON.parse(saved) : {
      teachers: [],
      departments: INITIAL_DEPARTMENTS,
      subjects: INITIAL_SUBJECTS,
      classes: generateClasses(),
      assignments: [],
      activeTerm: 'WHOLE_YEAR' as Term
    };
  });

  useEffect(() => {
    localStorage.setItem('vn_scheduler_v1', JSON.stringify(data));
  }, [data]);

  const setTerm = (term: Term) => setData(prev => ({ ...prev, activeTerm: term }));

  // Teacher Actions
  const addTeacher = (t: Teacher) => setData(prev => ({ ...prev, teachers: [...prev.teachers, t] }));
  const updateTeacher = (t: Teacher) => setData(prev => ({ 
    ...prev, 
    teachers: prev.teachers.map(x => x.id === t.id ? t : x) 
  }));
  const removeTeacher = (id: string) => setData(prev => ({ 
    ...prev, 
    teachers: prev.teachers.filter(x => x.id !== id),
    assignments: prev.assignments.filter(x => x.teacherId !== id) 
  }));

  // Subject Actions
  const addSubject = (s: Subject) => setData(prev => ({ ...prev, subjects: [...prev.subjects, s] }));
  const updateSubject = (s: Subject) => setData(prev => ({ 
    ...prev, 
    subjects: prev.subjects.map(x => x.id === s.id ? s : x) 
  }));
  const removeSubject = (id: string) => setData(prev => ({ 
    ...prev, 
    subjects: prev.subjects.filter(x => x.id !== id),
    assignments: prev.assignments.filter(x => x.subjectId !== id) 
  }));

  // Class Actions
  const addClass = (c: ClassGroup) => setData(prev => ({ ...prev, classes: [...prev.classes, c].sort((a,b) => a.grade - b.grade || a.name.localeCompare(b.name)) }));
  const updateClass = (c: ClassGroup) => setData(prev => ({ 
    ...prev, 
    classes: prev.classes.map(x => x.id === c.id ? c : x).sort((a,b) => a.grade - b.grade || a.name.localeCompare(b.name)) 
  }));
  const removeClass = (id: string) => setData(prev => ({ 
    ...prev, 
    classes: prev.classes.filter(x => x.id !== id),
    assignments: prev.assignments.filter(x => x.classId !== id) 
  }));

  // Department Actions
  const addDepartment = (d: Department) => setData(prev => ({ ...prev, departments: [...prev.departments, d] }));
  const updateDepartment = (d: Department) => setData(prev => ({ 
    ...prev, 
    departments: prev.departments.map(x => x.id === d.id ? d : x) 
  }));
  const removeDepartment = (id: string) => setData(prev => {
    // Also consider impact on teachers/subjects
    return { 
      ...prev, 
      departments: prev.departments.filter(x => x.id !== id) 
    };
  });

  // Assignment Actions
  const addAssignment = (a: Assignment) => setData(prev => ({ ...prev, assignments: [...prev.assignments, a] }));
  const updateAssignment = (a: Assignment) => setData(prev => ({ 
    ...prev, 
    assignments: prev.assignments.map(x => x.id === a.id ? a : x) 
  }));
  const removeAssignment = (id: string) => setData(prev => ({ 
    ...prev, 
    assignments: prev.assignments.filter(x => x.id !== id) 
  }));

  // Data Management
  const resetData = () => {
     if(confirm("Bạn có chắc muốn xóa toàn bộ dữ liệu?")) {
         localStorage.removeItem('vn_scheduler_v1');
         window.location.reload();
     }
  }

  const importData = (jsonData: string) => {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed.teachers && parsed.assignments && parsed.subjects && parsed.classes) {
        if (parsed.assignments) {
          parsed.assignments = parsed.assignments.map((a: any) => ({
            ...a,
            periodsPerWeek: Number(a.periodsPerWeek)
          }));
        }
        setData(parsed);
        alert('Nhập dữ liệu thành công! Dữ liệu cũ đã được thay thế.');
      } else {
        alert('File dữ liệu không hợp lệ.');
      }
    } catch (e) {
      alert('Lỗi đọc file JSON.');
    }
  };

  const mergeJsonData = (jsonData: string) => {
    try {
        const parsed = JSON.parse(jsonData);
        
        if (!parsed.assignments || !Array.isArray(parsed.assignments)) {
            alert("File JSON không chứa dữ liệu phân công hợp lệ.");
            return;
        }

        let addedCount = 0;
        let updatedCount = 0;
        let newTeachersCount = 0;

        // 1. Merge Teachers (Prevent ID collision, Add missing)
        const currentTeachers = [...data.teachers];
        if (parsed.teachers && Array.isArray(parsed.teachers)) {
            parsed.teachers.forEach((incomingT: Teacher) => {
                const exists = currentTeachers.find(t => t.id === incomingT.id);
                if (!exists) {
                    currentTeachers.push(incomingT);
                    newTeachersCount++;
                }
            });
        }

        // 2. Merge Assignments
        const currentAssignments = [...data.assignments];
        
        parsed.assignments.forEach((incomingA: Assignment) => {
            // Find if assignment exists based on Business Key: Class + Subject + Term
            // Note: We don't use 'id' because different computers generate different random IDs
            const existingIndex = currentAssignments.findIndex(curr => 
                curr.classId === incomingA.classId && 
                curr.subjectId === incomingA.subjectId && 
                (curr.term === 'WHOLE_YEAR' || incomingA.term === 'WHOLE_YEAR' ? true : curr.term === incomingA.term)
            );

            if (existingIndex > -1) {
                // Update existing assignment (Department head overrides Admin's blank or old one)
                const existing = currentAssignments[existingIndex];
                // Only update if teacher is different or details changed
                if (existing.teacherId !== incomingA.teacherId || existing.periodsPerWeek !== Number(incomingA.periodsPerWeek)) {
                    currentAssignments[existingIndex] = {
                        ...existing,
                        teacherId: incomingA.teacherId,
                        periodsPerWeek: Number(incomingA.periodsPerWeek),
                        note: incomingA.note || existing.note,
                        term: incomingA.term // Ensure term consistency
                    };
                    updatedCount++;
                }
            } else {
                // Add new assignment
                currentAssignments.push({
                    ...incomingA,
                    periodsPerWeek: Number(incomingA.periodsPerWeek)
                });
                addedCount++;
            }
        });

        setData(prev => ({
            ...prev,
            teachers: currentTeachers,
            assignments: currentAssignments
        }));

        alert(`Gộp dữ liệu thành công!\n- Thêm mới: ${addedCount} phân công\n- Cập nhật: ${updatedCount} phân công\n- Thêm GV mới: ${newTeachersCount}`);

    } catch (e) {
        console.error(e);
        alert("Lỗi khi đọc file JSON. Vui lòng kiểm tra định dạng.");
    }
  };

  const getTeacherLoad = (teacherId: string, term: Term): TeacherLoad => {
    const teacher = data.teachers.find(t => t.id === teacherId);
    if (!teacher) return { assigned: 0, reduction: 0, quota: 19, balance: 0, assignedT1: 0, assignedT2: 0, balanceT1: 0, balanceT2: 0 };

    const totalReduction = teacher.positions.reduce((acc, pos) => acc + pos.reduction, 0);
    const quota = Math.max(0, teacher.baseQuota - totalReduction);
    
    const allAssignments = data.assignments.filter(a => a.teacherId === teacherId);

    const assignedT1 = allAssignments
        .filter(a => a.term === 'WHOLE_YEAR' || a.term === 'TERM_1')
        .reduce((acc, curr) => acc + Number(curr.periodsPerWeek), 0);

    const assignedT2 = allAssignments
        .filter(a => a.term === 'WHOLE_YEAR' || a.term === 'TERM_2')
        .reduce((acc, curr) => acc + Number(curr.periodsPerWeek), 0);

    let assigned = 0;
    if (term === 'TERM_1') assigned = assignedT1;
    else if (term === 'TERM_2') assigned = assignedT2;
    else {
        assigned = (assignedT1 + assignedT2) / 2;
    }

    return {
      assigned,
      reduction: totalReduction,
      quota,
      balance: assigned - quota, 
      assignedT1,
      assignedT2,
      balanceT1: assignedT1 - quota,
      balanceT2: assignedT2 - quota
    };
  };

  return (
    <StoreContext.Provider value={{ 
      ...data, 
      setTerm, 
      addTeacher, updateTeacher, removeTeacher, 
      addAssignment, updateAssignment, removeAssignment, 
      addSubject, updateSubject, removeSubject,
      addClass, updateClass, removeClass,
      addDepartment, updateDepartment, removeDepartment,
      getTeacherLoad, importData, mergeJsonData, resetData 
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used within StoreProvider");
  return context;
};