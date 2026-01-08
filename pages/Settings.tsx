import React, { useState, useRef } from 'react';
import { useStore } from '../store';
import { Download, Upload, Trash2, Plus, RefreshCw, Edit2, Check, X, FileSpreadsheet, FileUp, Merge } from 'lucide-react';
import { Subject, ClassGroup, Department } from '../types';

export const Settings = () => {
  const { 
    subjects, classes, departments, 
    addSubject, updateSubject, removeSubject, 
    addClass, updateClass, removeClass,
    addDepartment, updateDepartment, removeDepartment,
    importData, mergeJsonData, resetData, 
    teachers, assignments, activeTerm, addAssignment
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mergeJsonRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Tab state
  const [activeTab, setActiveTab] = useState<'subjects' | 'classes' | 'departments' | 'data'>('data');

  // Edit states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<any>(null);

  // Form states
  const [newSubName, setNewSubName] = useState('');
  const [newSubDept, setNewSubDept] = useState('');
  const [newSubPer, setNewSubPer] = useState(2);

  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState(6);

  const [newDeptName, setNewDeptName] = useState('');

  // --- FULL BACKUP/RESTORE ---
  const handleExport = () => {
    const data = { teachers, departments, subjects, classes, assignments, activeTerm };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EduSchedule_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
  };

  const handleImportClick = () => fileInputRef.current?.click();
  const handleMergeJsonClick = () => mergeJsonRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      importData(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleMergeJsonChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      mergeJsonData(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- CSV ASSIGNMENT IMPORT ---
  const handleDownloadTemplate = () => {
    // We construct a CSV where the first 6 columns are for Input, followed by an empty spacing column,
    // then 3 columns for reference data.
    
    // Header Row
    let csvContent = "\uFEFFTên Giáo Viên,Tên Môn,Tên Lớp,Số Tiết,Học Kỳ (0=Cả Năm/1=HK1/2=HK2),Ghi Chú,,DANH SÁCH GIÁO VIÊN,DANH SÁCH MÔN,DANH SÁCH LỚP\n";
    
    // Example Data Row
    csvContent += `Nguyễn Văn A,Toán,6A1,4,0,Ví dụ mẫu,,,,, \n`;

    // Reference Data Rows
    const maxRows = Math.max(teachers.length, subjects.length, classes.length);

    for (let i = 0; i < maxRows; i++) {
        const t = teachers[i] ? teachers[i].name : "";
        const s = subjects[i] ? subjects[i].name : "";
        const c = classes[i] ? classes[i].name : "";
        
        // 6 empty commas for input cols + 1 empty comma for spacing + Ref Data
        // Total 7 commas before the first ref column
        csvContent += `,,,,,,,${t},${s},${c}\n`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "Mau_Nhap_Phan_Cong.csv";
    a.click();
  }

  const handleCSVImportClick = () => csvInputRef.current?.click();

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      let successCount = 0;
      let errorCount = 0;
      let newAssignmentsCount = 0;
      let updatedAssignmentsCount = 0;

      // Start from index 1 to skip header.
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        // Simple CSV split. 
        // Note: The file might have many trailing commas for ref data, but we only need the first 6.
        const parts = line.split(','); 
        
        if (parts.length < 4) continue; 

        const [tName, sName, cName, periodsStr, termCode, note] = parts.slice(0, 6).map(p => p?.trim());
        
        // Skip rows that look like reference data (empty input columns)
        if (!tName && !sName && !cName) continue;

        // Find by Name (Case insensitive)
        const teacher = teachers.find(t => t.name.toLowerCase() === tName?.toLowerCase());
        const subject = subjects.find(s => s.name.toLowerCase() === sName?.toLowerCase());
        const cls = classes.find(c => c.name.toLowerCase() === cName?.toLowerCase());

        if (teacher && subject && cls) {
           let term: any = 'WHOLE_YEAR';
           if (termCode === '1') term = 'TERM_1';
           if (termCode === '2') term = 'TERM_2';

           // Check if assignment exists
           const existingIndex = assignments.findIndex(a => 
               a.classId === cls.id && 
               a.subjectId === subject.id &&
               (term === 'WHOLE_YEAR' ? true : a.term === term)
           );

           if (existingIndex >= 0) {
               updatedAssignmentsCount++; 
           }

           addAssignment({
             id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
             teacherId: teacher.id,
             subjectId: subject.id,
             classId: cls.id,
             periodsPerWeek: Number(periodsStr) || subject.defaultPeriods,
             term: term,
             note: note
           });
           successCount++;
           newAssignmentsCount++;
        } else {
           errorCount++;
        }
      }
      alert(`Đã nhập xong!\n- Đã thêm: ${newAssignmentsCount} phân công\n- Dòng lỗi/Không tìm thấy tên: ${errorCount}`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // CRUD Actions
  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubName && newSubDept) {
      addSubject({ id: Date.now().toString(), name: newSubName, departmentId: newSubDept, defaultPeriods: Number(newSubPer) });
      setNewSubName('');
    }
  };

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (newClassName) {
      addClass({ id: newClassName, name: newClassName, grade: Number(newClassGrade) });
      setNewClassName('');
    }
  };

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (newDeptName) {
      addDepartment({ id: Date.now().toString(), name: newDeptName });
      setNewDeptName('');
    }
  };

  // Inline Edit Handlers
  const startEditing = (item: any) => {
    setEditingId(item.id);
    setEditValue({ ...item });
  };

  const saveEdit = () => {
    if (!editValue) return;
    if (activeTab === 'subjects') updateSubject(editValue);
    if (activeTab === 'classes') updateClass(editValue);
    if (activeTab === 'departments') updateDepartment(editValue);
    setEditingId(null);
    setEditValue(null);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800">Cấu hình Hệ thống</h2>

      <div className="flex space-x-2 border-b border-gray-200 overflow-x-auto">
        {[
          { id: 'data', label: 'Dữ liệu & Sao lưu' },
          { id: 'departments', label: 'Tổ chuyên môn' },
          { id: 'classes', label: 'Quản lý Lớp học' },
          { id: 'subjects', label: 'Quản lý Môn học' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id as any); setEditingId(null); }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.id 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'data' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Sao lưu & Phục hồi (Toàn bộ)</h3>
            <div className="flex flex-col gap-3 mt-4">
              <button onClick={handleExport} className="flex items-center justify-center space-x-2 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition">
                <Download size={20} /> <span>Tải về bản sao lưu (.json)</span>
              </button>
              
              <div className="border-t border-gray-200 my-2"></div>
              
              <button onClick={handleImportClick} className="flex items-center justify-center space-x-2 bg-white border border-gray-300 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-50 transition">
                <Upload size={20} /> <span>Khôi phục từ file Backup</span>
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" />

              <button onClick={handleMergeJsonClick} className="flex items-center justify-center space-x-2 bg-purple-50 border border-purple-200 text-purple-700 px-4 py-3 rounded-lg hover:bg-purple-100 transition">
                <Merge size={20} /> <span>Gộp dữ liệu JSON (Tổ trưởng)</span>
              </button>
              <input type="file" ref={mergeJsonRef} onChange={handleMergeJsonChange} className="hidden" accept=".json" />
              <p className="text-xs text-gray-500 italic text-center">
                 * Chức năng dành cho Admin để tổng hợp file từ các Tổ trưởng.
              </p>
            </div>
          </div>

           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Nhập Phân công từ Excel</h3>
            <div className="flex flex-col gap-3 mt-4">
              <button onClick={handleDownloadTemplate} className="flex items-center justify-center space-x-2 bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700 transition">
                <FileSpreadsheet size={20} /> <span>Tải mẫu nhập liệu (.csv)</span>
              </button>
              <p className="text-xs text-gray-500 italic text-center">
                 * File mẫu có kèm danh sách GV/Môn/Lớp tham khảo để copy chính xác.
              </p>
              
              <div className="border-t border-gray-200 my-2"></div>

              <button onClick={handleCSVImportClick} className="flex items-center justify-center space-x-2 bg-white border border-green-600 text-green-700 px-4 py-3 rounded-lg hover:bg-green-50 transition">
                <FileUp size={20} /> <span>Tải lên file Excel (.csv)</span>
              </button>
              <input type="file" ref={csvInputRef} onChange={handleCSVUpload} className="hidden" accept=".csv" />
              <p className="text-xs text-gray-500 italic text-center">
                 * Hệ thống sẽ tự động nhận diện theo Tên Giáo viên/Môn/Lớp.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-red-200 md:col-span-2">
            <button onClick={resetData} className="w-full flex items-center justify-center space-x-2 bg-red-100 text-red-700 px-4 py-3 rounded-lg hover:bg-red-200 transition">
              <RefreshCw size={20} /> <span>Xóa toàn bộ dữ liệu (Reset)</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
            <h3 className="font-bold text-gray-800 mb-4">Thêm Tổ chuyên môn</h3>
            <form onSubmit={handleAddDept} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên Tổ bộ môn</label>
                <input required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                  placeholder="VD: Tổ Ngữ Văn" value={newDeptName} onChange={e => setNewDeptName(e.target.value)} />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium">Thêm</button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="max-h-[600px] overflow-y-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Tên Tổ</th>
                    <th className="px-6 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {departments.map(d => (
                    <tr key={d.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 text-sm font-medium text-gray-900">
                        {editingId === d.id ? (
                          <input className="border border-gray-300 rounded px-3 py-1.5 w-full bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                            value={editValue.name} onChange={e => setEditValue({...editValue, name: e.target.value})} />
                        ) : d.name}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="flex justify-end space-x-1">
                          {editingId === d.id ? (
                            <>
                              <button onClick={saveEdit} className="p-1.5 text-green-600 hover:bg-green-50 rounded"><Check size={18} /></button>
                              <button onClick={() => setEditingId(null)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><X size={18} /></button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => startEditing(d)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                              <button onClick={() => { if(confirm('Xóa tổ có thể ảnh hưởng đến GV và Môn học hiện tại?')) removeDepartment(d.id); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
            <h3 className="font-bold text-gray-800 mb-4">Thêm Lớp học</h3>
            <form onSubmit={handleAddClass} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Khối</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" value={newClassGrade} onChange={e => setNewClassGrade(Number(e.target.value))}>
                  {[6,7,8,9].map(g => <option key={g} value={g}>Khối {g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên lớp</label>
                <input required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: 6A5" value={newClassName} onChange={e => setNewClassName(e.target.value)} />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium">Thêm</button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="max-h-[600px] overflow-y-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Khối</th>
                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Tên lớp</th>
                    <th className="px-6 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {classes.map(c => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 text-sm text-gray-600">
                         {editingId === c.id ? (
                            <select className="border border-gray-300 rounded px-2 py-1.5 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                              value={editValue.grade} onChange={e => setEditValue({...editValue, grade: Number(e.target.value)})}>
                               {[6,7,8,9].map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                         ) : c.grade}
                      </td>
                      <td className="px-6 py-3 text-sm font-medium text-gray-900">
                        {editingId === c.id ? (
                          <input className="border border-gray-300 rounded px-3 py-1.5 w-full bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                            value={editValue.name} onChange={e => setEditValue({...editValue, name: e.target.value})} />
                        ) : c.name}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="flex justify-end space-x-1">
                          {editingId === c.id ? (
                            <>
                              <button onClick={saveEdit} className="p-1.5 text-green-600 hover:bg-green-50 rounded"><Check size={18} /></button>
                              <button onClick={() => setEditingId(null)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><X size={18} /></button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => startEditing(c)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                              <button onClick={() => { if(confirm('Xóa lớp này sẽ xóa cả phân công liên quan?')) removeClass(c.id); }} className="text-red-500 hover:bg-red-50 p-1.5 rounded"><Trash2 size={16} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'subjects' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit">
            <h3 className="font-bold text-gray-800 mb-4">Thêm Môn học</h3>
            <form onSubmit={handleAddSubject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên môn</label>
                <input required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                  placeholder="VD: Tin học 2" value={newSubName} onChange={e => setNewSubName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tổ chuyên môn</label>
                <select required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={newSubDept} onChange={e => setNewSubDept(e.target.value)}>
                  <option value="">-- Chọn tổ --</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số tiết/tuần (Mặc định)</label>
                <input required type="number" step="0.5" className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                  value={newSubPer} onChange={e => setNewSubPer(Number(e.target.value))} />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium">Thêm</button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="max-h-[600px] overflow-y-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Tên môn</th>
                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Tổ CM</th>
                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase text-center">Tiết</th>
                    <th className="px-6 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {subjects.map(s => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3 text-sm font-medium text-gray-900">
                        {editingId === s.id ? (
                          <input className="border border-gray-300 rounded px-3 py-1.5 w-full bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                            value={editValue.name} onChange={e => setEditValue({...editValue, name: e.target.value})} />
                        ) : s.name}
                      </td>
                      <td className="px-6 py-3 text-sm text-gray-600">
                         {editingId === s.id ? (
                           <select className="border border-gray-300 rounded px-3 py-1.5 w-full bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                              value={editValue.departmentId} onChange={e => setEditValue({...editValue, departmentId: e.target.value})}>
                              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                           </select>
                         ) : departments.find(d => d.id === s.departmentId)?.name}
                      </td>
                      <td className="px-6 py-3 text-sm text-center text-gray-600">
                         {editingId === s.id ? (
                           <input type="number" step="0.5" className="border border-gray-300 rounded px-2 py-1.5 w-20 text-center bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                              value={editValue.defaultPeriods} onChange={e => setEditValue({...editValue, defaultPeriods: Number(e.target.value)})} />
                         ) : s.defaultPeriods}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <div className="flex justify-end space-x-1">
                          {editingId === s.id ? (
                            <>
                              <button onClick={saveEdit} className="p-1.5 text-green-600 hover:bg-green-50 rounded"><Check size={18} /></button>
                              <button onClick={() => setEditingId(null)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><X size={18} /></button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => startEditing(s)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                              <button onClick={() => { if(confirm('Xóa môn sẽ xóa phân công liên quan?')) removeSubject(s.id); }} className="text-red-500 hover:bg-red-50 p-1.5 rounded"><Trash2 size={16} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};