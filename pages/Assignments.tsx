import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '../store';
import { Plus, X, CalendarCheck, Check, MessageSquare, Edit2, RotateCcw, Save, Layers, CheckSquare, Square, Search, Sparkles, AlertTriangle, AlertCircle } from 'lucide-react';
import { Assignment, Term } from '../types';

export const Assignments = () => {
  const { teachers, subjects, classes, assignments, addAssignment, updateAssignment, removeAssignment, activeTerm, departments, getTeacherLoad } = useStore();
  
  // Form State
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [periods, setPeriods] = useState(0);
  const [assignTerm, setAssignTerm] = useState<Term>('WHOLE_YEAR');
  const [note, setNote] = useState('');
  const [showAllSubjects, setShowAllSubjects] = useState(false); // Toggle to ignore filter

  // Validation State
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [overloadWarning, setOverloadWarning] = useState<string | null>(null);

  // Inline Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{periods: number, note: string}>({ periods: 0, note: '' });

  // Filter State
  const [filterDept, setFilterDept] = useState('');
  const [filterGrade, setFilterGrade] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // --- HELPERS ---

  // Filter Subjects based on Teacher
  const availableSubjects = useMemo(() => {
    if (!selectedTeacher || showAllSubjects) return subjects;
    const teacher = teachers.find(t => t.id === selectedTeacher);
    if (!teacher) return subjects;
    return subjects.filter(s => s.departmentId === teacher.departmentId);
  }, [selectedTeacher, subjects, teachers, showAllSubjects]);

  // Reset subject when teacher changes
  useEffect(() => {
    if (selectedSubject && !availableSubjects.find(s => s.id === selectedSubject)) {
        setSelectedSubject('');
        setPeriods(0);
    }
  }, [selectedTeacher, availableSubjects]);

  // VALIDATION LOGIC: Check Conflicts & Overload
  useEffect(() => {
    let conflictMsg = null;
    let overloadMsg = null;

    // 1. Check Conflicts (Class + Subject already has a teacher IN THE SAME TIME SLOT)
    if (selectedSubject && selectedClasses.length > 0) {
        // Helper to check if two terms overlap
        const isTermOverlap = (t1: Term, t2: Term) => {
            if (t1 === 'WHOLE_YEAR' || t2 === 'WHOLE_YEAR') return true;
            return t1 === t2;
        };

        const conflictingClasses = selectedClasses.filter(clsId => {
            return assignments.some(a => 
                a.classId === clsId && 
                a.subjectId === selectedSubject &&
                isTermOverlap(a.term, assignTerm)
            );
        });

        if (conflictingClasses.length > 0) {
            const clsNames = classes.filter(c => conflictingClasses.includes(c.id)).map(c => c.name).join(', ');
            conflictMsg = `Lớp ${clsNames} đã có GV dạy môn này trong thời gian đã chọn!`;
        }
    }

    // 2. Check Overload
    if (selectedTeacher && periods > 0 && selectedClasses.length > 0) {
        const { balance } = getTeacherLoad(selectedTeacher, activeTerm);
        // balance = Assigned - Quota. (e.g. -2 means underloaded by 2)
        
        const totalNewLoad = periods * selectedClasses.length;
        const predictedBalance = balance + totalNewLoad;
        
        // Warn if they are going to be OVER quota (positive balance)
        // You can adjust the threshold (e.g., > 2) if you want to allow slight overload
        if (predictedBalance > 0) {
             overloadMsg = `Hiện tại: ${balance} tiết. Thêm +${totalNewLoad} tiết. Tổng dư dự kiến: +${predictedBalance} tiết.`;
        }
    }

    setConflictWarning(conflictMsg);
    setOverloadWarning(overloadMsg);

  }, [selectedTeacher, selectedSubject, selectedClasses, periods, assignTerm, assignments, classes, getTeacherLoad, activeTerm]);


  // --- AUTO ASSIGN LOGIC ---
  const handleAutoAssign = () => {
    if (!confirm(`Hệ thống sẽ tự động điền giáo viên cho các lớp CHƯA CÓ phân công (${activeTerm === 'WHOLE_YEAR' ? 'Cả năm' : activeTerm}).\n\nQuy tắc:\n1. Ưu tiên môn ít tiết trước.\n2. Chọn GV cùng tổ có số tiết dư nhiều nhất.\n\nTiếp tục?`)) return;

    let addedCount = 0;
    
    // Sort subjects: Fewest periods first
    const sortedSubjects = [...subjects].sort((a, b) => a.defaultPeriods - b.defaultPeriods);

    const teacherBalances: Record<string, number> = {};
    teachers.forEach(t => {
        const { balance } = getTeacherLoad(t.id, activeTerm);
        teacherBalances[t.id] = balance;
    });

    classes.forEach(cls => {
        sortedSubjects.forEach(sub => {
            const exists = assignments.some(a => 
                a.classId === cls.id && 
                a.subjectId === sub.id && 
                (activeTerm === 'WHOLE_YEAR' ? true : (a.term === 'WHOLE_YEAR' || a.term === activeTerm))
            );

            if (exists) return;

            const candidates = teachers.filter(t => t.departmentId === sub.departmentId);
            // Sort candidates by current available balance (Highest first)
            candidates.sort((a, b) => teacherBalances[b.id] - teacherBalances[a.id]);

            let bestTeacher = candidates.find(t => teacherBalances[t.id] >= sub.defaultPeriods);
            if (!bestTeacher && candidates.length > 0) {
                 bestTeacher = candidates[0]; // Fallback to max balance even if negative
            }

            if (bestTeacher) {
                addAssignment({
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                    teacherId: bestTeacher.id,
                    subjectId: sub.id,
                    classId: cls.id,
                    periodsPerWeek: sub.defaultPeriods,
                    term: activeTerm,
                    note: 'Tự động'
                });
                
                teacherBalances[bestTeacher.id] -= sub.defaultPeriods;
                addedCount++;
            }
        });
    });

    alert(`Đã phân công tự động thành công ${addedCount} lượt!`);
  };

  const classesByGrade = useMemo(() => {
    const grouped: Record<number, typeof classes> = {};
    classes.forEach(c => {
      if (!grouped[c.grade]) grouped[c.grade] = [];
      grouped[c.grade].push(c);
    });
    return grouped;
  }, [classes]);

  const toggleClass = (classId: string) => {
    setSelectedClasses(prev => 
      prev.includes(classId) ? prev.filter(id => id !== classId) : [...prev, classId]
    );
  };

  const toggleGrade = (grade: number) => {
    const classIdsInGrade = classesByGrade[grade]?.map(c => c.id) || [];
    const allSelected = classIdsInGrade.every(id => selectedClasses.includes(id));
    if (allSelected) {
        setSelectedClasses(prev => prev.filter(id => !classIdsInGrade.includes(id)));
    } else {
        setSelectedClasses(prev => {
            const current = new Set(prev);
            classIdsInGrade.forEach(id => current.add(id));
            return Array.from(current);
        });
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher || !selectedSubject || selectedClasses.length === 0) return;
    if (conflictWarning) {
        alert("Vui lòng giải quyết cảnh báo trùng lịch trước khi thêm.");
        return;
    }

    selectedClasses.forEach(classId => {
      addAssignment({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        teacherId: selectedTeacher,
        subjectId: selectedSubject,
        classId: classId,
        periodsPerWeek: Number(periods),
        term: assignTerm,
        note: note ? note : undefined
      });
    });

    setSelectedClasses([]);
    setNote('');
  };

  const handleSubjectChange = (subId: string) => {
    setSelectedSubject(subId);
    const sub = subjects.find(s => s.id === subId);
    if (sub) setPeriods(sub.defaultPeriods);
  };

  const getDefaultPeriods = () => {
    if(!selectedSubject) return 0;
    const sub = subjects.find(s => s.id === selectedSubject);
    return sub ? sub.defaultPeriods : 0;
  }

  const startEditing = (a: Assignment) => {
    setEditingId(a.id);
    setEditValues({ periods: a.periodsPerWeek, note: a.note || '' });
  };

  const saveEdit = (original: Assignment) => {
    updateAssignment({ ...original, periodsPerWeek: editValues.periods, note: editValues.note });
    setEditingId(null);
  };

  const filteredAssignments = assignments.filter(a => {
    if (activeTerm === 'TERM_1' && a.term === 'TERM_2') return false;
    if (activeTerm === 'TERM_2' && a.term === 'TERM_1') return false;
    
    if (filterDept) {
      const teacher = teachers.find(t => t.id === a.teacherId);
      if (teacher?.departmentId !== filterDept) return false;
    }

    if (filterGrade) {
        const cls = classes.find(c => c.id === a.classId);
        if (cls && cls.grade.toString() !== filterGrade) return false;
    }

    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const teacher = teachers.find(t => t.id === a.teacherId);
        const subject = subjects.find(s => s.id === a.subjectId);
        const cls = classes.find(c => c.id === a.classId);
        const teacherName = teacher?.name.toLowerCase() || '';
        const subjectName = subject?.name.toLowerCase() || '';
        const className = cls?.name.toLowerCase() || a.classId.toLowerCase();
        if (!teacherName.includes(query) && !subjectName.includes(query) && !className.includes(query)) return false;
    }
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
      
      {/* LEFT: Assignment Form */}
      <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-200 overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Plus className="bg-blue-100 text-blue-600 p-1 rounded-md" size={24} />
            Phân công
            </h3>
            <button 
                type="button"
                onClick={handleAutoAssign}
                className="text-xs bg-purple-100 text-purple-700 hover:bg-purple-200 px-3 py-1.5 rounded-full flex items-center gap-1 font-medium transition"
                title="Tự động điền giáo viên cho các lớp trống"
            >
                <Sparkles size={14} /> Tự động
            </button>
        </div>
        
        <form onSubmit={handleAdd} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Thời điểm áp dụng</label>
            <div className="grid grid-cols-3 gap-2">
              {[ { id: 'WHOLE_YEAR', label: 'Cả Năm' }, { id: 'TERM_1', label: 'HK 1' }, { id: 'TERM_2', label: 'HK 2' } ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAssignTerm(opt.id as Term)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                    assignTerm === opt.id 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Giáo viên</label>
            <select required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
              value={selectedTeacher} onChange={e => setSelectedTeacher(e.target.value)}>
              <option value="">-- Chọn giáo viên --</option>
              {teachers.sort((a,b) => a.name.localeCompare(b.name)).map(t => {
                const { balance } = getTeacherLoad(t.id, activeTerm);
                return (
                  <option key={t.id} value={t.id}>
                    {t.name} (Dư: {balance})
                  </option>
                );
              })}
            </select>
            {overloadWarning && (
                <div className="mt-2 text-xs text-orange-600 bg-orange-50 p-2 rounded border border-orange-200 flex items-start gap-2">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>{overloadWarning}</span>
                </div>
            )}
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-medium text-gray-700">Môn học</label>
                {selectedTeacher && (
                    <button type="button" onClick={() => setShowAllSubjects(!showAllSubjects)} className="text-xs text-blue-600 hover:underline">
                        {showAllSubjects ? 'Hiện theo tổ' : 'Hiện tất cả'}
                    </button>
                )}
            </div>
            <select required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
              value={selectedSubject} onChange={e => handleSubjectChange(e.target.value)}
              disabled={!selectedTeacher}
            >
              <option value="">-- Chọn môn --</option>
              {availableSubjects.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.defaultPeriods} tiết)</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Chọn Lớp (Có thể chọn nhiều)</label>
            
            {conflictWarning && (
                <div className="mb-3 text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200 flex items-start gap-2">
                    <AlertCircle size={14} className="mt-0.5 shrink-0" />
                    <span>{conflictWarning}</span>
                </div>
            )}

            <div className={`border rounded-lg p-3 bg-white max-h-60 overflow-y-auto space-y-3 ${conflictWarning ? 'border-red-300' : 'border-gray-300'}`}>
              {[6, 7, 8, 9].map(grade => {
                const classIdsInGrade = classesByGrade[grade]?.map(c => c.id) || [];
                const allSelected = classIdsInGrade.length > 0 && classIdsInGrade.every(id => selectedClasses.includes(id));
                return (
                <div key={grade}>
                  <div className="flex justify-between items-center mb-1">
                    <div className="text-xs font-bold text-gray-400 uppercase">Khối {grade}</div>
                    <button type="button" onClick={() => toggleGrade(grade)} className="text-[10px] flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium bg-blue-50 px-1.5 py-0.5 rounded">
                        {allSelected ? <CheckSquare size={10} /> : <Square size={10} />}
                        {allSelected ? 'Bỏ chọn' : 'Chọn hết'}
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {classesByGrade[grade]?.map(c => {
                      const isSelected = selectedClasses.includes(c.id);
                      return (
                        <button key={c.id} type="button" onClick={() => toggleClass(c.id)}
                          className={`text-sm py-1.5 px-1 rounded border transition-all flex items-center justify-center ${
                            isSelected ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-sm' : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-blue-300'
                          }`}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )})}
            </div>
            <div className="text-xs text-right text-blue-600 mt-1 font-medium">
              Đã chọn: {selectedClasses.length} lớp
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số tiết/tuần</label>
                <div className="flex items-center space-x-2">
                   <input required type="number" step="0.5" min="0.5" 
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
                      value={periods} onChange={e => setPeriods(Number(e.target.value))} />
                    {selectedSubject && periods !== getDefaultPeriods() && (
                       <button type="button" onClick={() => setPeriods(getDefaultPeriods())} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition" title="Đặt lại về mặc định"><RotateCcw size={18} /></button>
                    )}
                </div>
             </div>
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
                <input type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="..." value={note} onChange={e => setNote(e.target.value)} />
             </div>
          </div>

          <button type="submit" disabled={selectedClasses.length === 0 || !!conflictWarning} 
            className="w-full bg-blue-600 text-white font-medium py-2.5 rounded-lg hover:bg-blue-700 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed">
            {selectedClasses.length > 1 ? `Phân công cho ${selectedClasses.length} lớp` : 'Thêm Phân công'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h3 className="font-bold text-gray-800 flex items-center gap-2 whitespace-nowrap">
            <CalendarCheck size={20} className="text-gray-500"/> 
            Danh sách ({activeTerm === 'WHOLE_YEAR' ? 'Toàn trường' : activeTerm === 'TERM_1' ? 'HK1' : 'HK2'})
          </h3>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            <div className="relative flex-grow sm:flex-grow-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input type="text" placeholder="Tìm GV, Môn, Lớp..." 
                    className="pl-10 pr-3 py-2 text-sm font-medium text-gray-900 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 outline-none w-full sm:w-56 shadow-sm placeholder:text-gray-400"
                    value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                />
            </div>
            <select className="text-sm border border-gray-300 rounded-md px-2 py-2 bg-white text-gray-900 shadow-sm outline-none focus:border-blue-500 font-medium"
                value={filterGrade} onChange={(e) => setFilterGrade(e.target.value)}>
                <option value="">Tất cả Khối</option>
                <option value="6">Khối 6</option>
                <option value="7">Khối 7</option>
                <option value="8">Khối 8</option>
                <option value="9">Khối 9</option>
            </select>
            <select className="text-sm border border-gray-300 rounded-md px-2 py-2 bg-white text-gray-900 shadow-sm outline-none focus:border-blue-500 font-medium max-w-[150px]"
                value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
                <option value="">Tất cả Tổ</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-white border-b sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Giáo viên</th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Lớp - Môn</th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase text-center w-24">Tiết</th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase text-center">Học kỳ</th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAssignments.map(a => {
                const teacher = teachers.find(t => t.id === a.teacherId);
                const subject = subjects.find(s => s.id === a.subjectId);
                const isEditing = editingId === a.id;
                return (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{teacher?.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <div className="flex flex-col">
                        <div className="flex items-center">
                          <span className="font-bold bg-gray-100 px-1.5 py-0.5 rounded text-gray-800 mr-2">{a.classId}</span>
                          <span>{subject?.name}</span>
                        </div>
                        {isEditing ? (
                           <input className="mt-1 border border-gray-300 rounded p-1.5 w-full text-sm text-gray-900 font-medium bg-white focus:ring-2 focus:ring-blue-500 outline-none" 
                             placeholder="Ghi chú..." value={editValues.note} onChange={e => setEditValues({...editValues, note: e.target.value})} />
                        ) : (
                          a.note && <span className="text-xs text-blue-600 font-medium italic mt-0.5 flex items-center gap-1"><MessageSquare size={10} /> {a.note}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-center font-semibold text-gray-900">
                       {isEditing ? (
                          <input type="number" step="0.5" className="w-16 border border-gray-300 rounded p-1.5 text-center text-sm font-bold text-gray-900 bg-white focus:ring-2 focus:ring-blue-500 outline-none" 
                            value={editValues.periods} onChange={e => setEditValues({...editValues, periods: Number(e.target.value)})} />
                       ) : a.periodsPerWeek}
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        a.term === 'WHOLE_YEAR' ? 'bg-purple-100 text-purple-700' :
                        a.term === 'TERM_1' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {a.term === 'WHOLE_YEAR' ? 'Cả năm' : a.term === 'TERM_1' ? 'HK1' : 'HK2'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end items-center space-x-2">
                        {isEditing ? (
                           <>
                             <button onClick={() => saveEdit(a)} className="text-green-600 hover:bg-green-100 p-1.5 rounded transition"><Save size={16} /></button>
                             <button onClick={() => setEditingId(null)} className="text-red-600 hover:bg-red-100 p-1.5 rounded transition"><X size={16} /></button>
                           </>
                        ) : (
                           <>
                             <button onClick={() => startEditing(a)} className="text-blue-500 hover:bg-blue-100 p-1.5 rounded transition"><Edit2 size={16} /></button>
                             <button onClick={() => removeAssignment(a.id)} className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded transition"><X size={16} /></button>
                           </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredAssignments.length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-gray-400">Không có dữ liệu phù hợp</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};