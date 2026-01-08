import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { Download, Filter, User, ChevronDown, Search, CheckSquare, Square, Calculator, Printer } from 'lucide-react';
import { Assignment } from '../types';

export const Reports = () => {
  const { teachers, assignments, activeTerm, departments, subjects, getTeacherLoad } = useStore();
  
  // Filters
  const [deptFilter, setDeptFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);
  const [onlyHomeroom, setOnlyHomeroom] = useState(false);

  // View Mode State
  const [viewMode, setViewMode] = useState<'WEEKLY' | 'TOTAL'>('WEEKLY');
  const [weeksCount, setWeeksCount] = useState(18); // Default 18 weeks for a term

  // UI State for Multi-select
  const [isMultiSelectOpen, setIsMultiSelectOpen] = useState(false);
  const [multiSelectSearch, setMultiSelectSearch] = useState('');
  const multiSelectRef = useRef<HTMLDivElement>(null);

  // Close multi-select when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (multiSelectRef.current && !multiSelectRef.current.contains(event.target as Node)) {
        setIsMultiSelectOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrint = () => {
    const tableHTML = document.getElementById('report-table')?.outerHTML;
    if (!tableHTML) return;

    const printWindow = window.open('', '', 'height=800,width=1200');
    if (!printWindow) return;

    const title = `BÁO CÁO PHÂN CÔNG CHUYÊN MÔN - ${activeTerm === 'WHOLE_YEAR' ? 'CẢ NĂM' : activeTerm === 'TERM_1' ? 'HỌC KỲ 1' : 'HỌC KỲ 2'}`;
    const subtitle = viewMode === 'WEEKLY' 
        ? '(Chế độ xem: Số tiết bình quân/Tuần)' 
        : `(Chế độ xem: Tổng số tiết - Tính trên ${weeksCount} tuần thực học)`;

    printWindow.document.write(`
      <html>
        <head>
          <title>In Báo Cáo</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: 'Times New Roman', serif; font-size: 11pt; color: #000; padding: 10px; }
            .header { text-align: center; margin-bottom: 20px; }
            .school-name { font-weight: bold; font-size: 12pt; text-transform: uppercase; margin-bottom: 5px; }
            h1 { font-size: 14pt; font-weight: bold; margin: 10px 0 5px 0; }
            .subtitle { font-style: italic; font-size: 11pt; margin-bottom: 5px; }
            
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #000; padding: 6px; vertical-align: middle; text-align: left; font-size: 10pt; }
            th { background-color: #f0f0f0 !important; font-weight: bold; text-align: center; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
            
            /* Signature Section */
            .signature-container { display: flex; justify-content: space-between; margin-top: 30px; padding: 0 50px; page-break-inside: avoid; }
            .signature-box { text-align: center; width: 200px; }
            .signature-title { font-weight: bold; margin-bottom: 70px; text-transform: uppercase; }
            
            /* Utility classes mapping for print */
            .bg-blue-50 { background-color: #f0f9ff !important; -webkit-print-color-adjust: exact; }
            .bg-orange-50 { background-color: #fff7ed !important; -webkit-print-color-adjust: exact; }
            .bg-red-50 { background-color: #fff1f2 !important; -webkit-print-color-adjust: exact; }
            .bg-yellow-50 { background-color: #fefce8 !important; -webkit-print-color-adjust: exact; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="school-name">TRƯỜNG THCS ........................................</div>
            <h1>${title}</h1>
            <div class="subtitle">${subtitle}</div>
            <div class="subtitle">Ngày xuất báo cáo: ${new Date().toLocaleDateString('vi-VN')}</div>
          </div>

          ${tableHTML}

          <div class="signature-container">
            <div class="signature-box">
              <div class="signature-title">Người Lập Biểu</div>
            </div>
            <div class="signature-box">
              <div class="signature-title">Tổ Chuyên Môn</div>
            </div>
            <div class="signature-box">
              <div class="signature-title">Ban Giám Hiệu</div>
            </div>
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    // Allow styles to load
    setTimeout(() => {
        printWindow.print();
    }, 500);
  };

  const exportHTML = () => {
    let tableHTML = document.getElementById('report-table')?.outerHTML;
    if (!tableHTML) return;

    // Add border="1" for Excel to recognize grid lines natively
    tableHTML = tableHTML.replace(/<table/g, '<table border="1" cellspacing="0" cellpadding="5"');
    
    const blob = new Blob([`
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8">
          <title>Báo Cáo Phân Công</title>
          <style>
            body { font-family: 'Times New Roman', serif; font-size: 11pt; }
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #000000; padding: 5px; vertical-align: middle; }
            th { background-color: #f0f0f0; font-weight: bold; text-align: center; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .font-bold { font-weight: bold; }
          </style>
        </head>
        <body>
          <h2>Báo cáo Phân công (${activeTerm === 'WHOLE_YEAR' ? 'Cả năm' : activeTerm})</h2>
          <p>Chế độ xem: ${viewMode === 'WEEKLY' ? 'Số tiết/Tuần' : `Tổng số tiết (${weeksCount} tuần)`}</p>
          ${tableHTML}
        </body>
      </html>
    `], { type: 'application/vnd.ms-excel' });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Phan_Cong_${activeTerm}_${viewMode}.xls`;
    a.click();
  };

  // Filter Logic
  const filteredTeachers = teachers.filter(t => {
    if (deptFilter && t.departmentId !== deptFilter) return false;
    
    // Multi-select logic
    if (selectedTeacherIds.length > 0 && !selectedTeacherIds.includes(t.id)) return false;

    if (onlyHomeroom) {
      const isHomeroom = t.positions.some(p => p.type === 'homeroom');
      if (!isHomeroom) return false;
    }
    if (subjectFilter) {
      const hasSubject = assignments.some(a => 
        a.teacherId === t.id && 
        a.subjectId === subjectFilter &&
        (activeTerm === 'WHOLE_YEAR' ? true : (a.term === 'WHOLE_YEAR' || a.term === activeTerm))
      );
      if (!hasSubject) return false;
    }
    return true;
  });

  const teachersForDropdown = deptFilter 
    ? teachers.filter(t => t.departmentId === deptFilter)
    : teachers;

  // Filter teachers inside the dropdown search
  const dropdownTeachers = teachersForDropdown.filter(t => 
    t.name.toLowerCase().includes(multiSelectSearch.toLowerCase())
  ).sort((a,b) => a.name.localeCompare(b.name));

  const isWholeYear = activeTerm === 'WHOLE_YEAR';
  const multiplier = viewMode === 'TOTAL' ? weeksCount : 1;

  // Helper to toggle teacher selection
  const toggleTeacherSelect = (id: string) => {
    setSelectedTeacherIds(prev => 
      prev.includes(id) ? prev.filter(tid => tid !== id) : [...prev, id]
    );
  };

  const renderSubjectDetails = (assigns: Assignment[]) => {
    assigns.sort((a, b) => a.classId.localeCompare(b.classId, undefined, { numeric: true, sensitivity: 'base' }));
    
    if (!isWholeYear) {
      return assigns.map(a => a.classId).join(', ');
    }

    const byTerm: Record<string, string[]> = { WHOLE_YEAR: [], TERM_1: [], TERM_2: [] };
    assigns.forEach(a => {
      byTerm[a.term].push(a.classId);
    });

    const parts = [];
    if (byTerm.WHOLE_YEAR.length > 0) parts.push(byTerm.WHOLE_YEAR.join(', '));
    if (byTerm.TERM_1.length > 0) parts.push(`${byTerm.TERM_1.join(', ')} (HK1)`);
    if (byTerm.TERM_2.length > 0) parts.push(`${byTerm.TERM_2.join(', ')} (HK2)`);
    
    return parts.join('; ');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Báo cáo Tổng hợp ({activeTerm === 'WHOLE_YEAR' ? 'Cả Năm' : activeTerm === 'TERM_1' ? 'HK1' : 'HK2'})</h2>
        <div className="flex gap-2">
            <button onClick={handlePrint} className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition shadow-sm whitespace-nowrap">
                <Printer size={18} />
                <span>In Báo Cáo</span>
            </button>
            <button onClick={exportHTML} className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition shadow-sm whitespace-nowrap">
                <Download size={18} />
                <span>Xuất Excel</span>
            </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 space-y-4">
        
        {/* Row 1: Filters */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-gray-500 font-medium mb-1">
            <Filter size={20} />
            <span>Bộ lọc:</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
             <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-900 outline-none focus:ring-2 focus:ring-blue-500"
              value={deptFilter} onChange={e => { setDeptFilter(e.target.value); setSelectedTeacherIds([]); }}>
              <option value="">-- Tất cả Tổ CM --</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>

            <select className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-900 outline-none focus:ring-2 focus:ring-blue-500"
              value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}>
              <option value="">-- Tất cả Môn học --</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>

            {/* Custom Multi-select Dropdown */}
            <div className="relative" ref={multiSelectRef}>
              <button 
                onClick={() => setIsMultiSelectOpen(!isMultiSelectOpen)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-900 outline-none focus:ring-2 focus:ring-blue-500 flex justify-between items-center text-left"
              >
                <span className="truncate">
                  {selectedTeacherIds.length === 0 
                    ? '-- Chọn nhiều Giáo viên --' 
                    : `Đã chọn ${selectedTeacherIds.length} giáo viên`}
                </span>
                <ChevronDown size={16} className="text-gray-500" />
              </button>
              
              {isMultiSelectOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-80 flex flex-col">
                  <div className="p-2 border-b">
                    <div className="relative">
                      <Search size={14} className="absolute left-2 top-2.5 text-gray-400" />
                      <input 
                        type="text" 
                        placeholder="Tìm tên..." 
                        className="w-full pl-7 pr-2 py-1.5 text-xs border rounded bg-gray-50 focus:outline-none focus:border-blue-500"
                        value={multiSelectSearch}
                        onChange={e => setMultiSelectSearch(e.target.value)}
                        autoFocus
                      />
                    </div>
                  </div>
                  <div className="overflow-y-auto flex-1 p-1">
                    <button 
                       className="w-full text-left px-2 py-1.5 text-xs text-blue-600 hover:bg-blue-50 rounded mb-1 font-medium"
                       onClick={() => setSelectedTeacherIds([])}
                    >
                      Bỏ chọn tất cả
                    </button>
                    {dropdownTeachers.map(t => (
                      <div 
                        key={t.id} 
                        className="flex items-center gap-2 px-2 py-2 hover:bg-gray-100 rounded cursor-pointer"
                        onClick={() => toggleTeacherSelect(t.id)}
                      >
                        <div className={`text-blue-600 ${selectedTeacherIds.includes(t.id) ? 'opacity-100' : 'opacity-0'}`}>
                          <CheckSquare size={16} />
                        </div>
                        <span className="text-sm text-gray-800">{t.name}</span>
                      </div>
                    ))}
                    {dropdownTeachers.length === 0 && <div className="p-2 text-xs text-gray-500 text-center">Không tìm thấy</div>}
                  </div>
                </div>
              )}
            </div>

            <button onClick={() => setOnlyHomeroom(!onlyHomeroom)}
              className={`flex items-center justify-center space-x-2 border rounded-lg px-3 py-2 text-sm transition-colors ${
                onlyHomeroom ? 'bg-blue-50 border-blue-500 text-blue-700 font-medium' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <User size={16} />
              <span>{onlyHomeroom ? 'Chỉ GVCN' : 'Lọc GVCN'}</span>
            </button>
          </div>
        </div>

        {/* Row 2: View Options (Total Periods) */}
        <div className="border-t pt-3 flex flex-col md:flex-row items-center justify-between gap-4">
           <div className="flex items-center gap-2 text-gray-500 font-medium">
             <Calculator size={20} />
             <span>Chế độ tính toán:</span>
           </div>
           
           <div className="flex items-center gap-4 bg-gray-50 p-1.5 rounded-lg border border-gray-200">
              <button
                onClick={() => setViewMode('WEEKLY')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                   viewMode === 'WEEKLY' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Theo Tuần
              </button>
              <button
                onClick={() => setViewMode('TOTAL')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                   viewMode === 'TOTAL' ? 'bg-white text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Tổng số tiết
              </button>
           </div>

           {viewMode === 'TOTAL' && (
             <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-4 duration-300">
               <span className="text-sm text-gray-700">Số tuần thực học:</span>
               <input 
                 type="number" 
                 min="1" max="52"
                 value={weeksCount}
                 onChange={(e) => setWeeksCount(Number(e.target.value))}
                 className="w-16 border border-purple-300 focus:border-purple-500 rounded px-2 py-1 text-center font-bold text-purple-700 bg-white outline-none"
               />
               <span className="text-xs text-gray-500 italic">(Dùng để nhân hệ số)</span>
             </div>
           )}

           <div className="flex-1 text-right text-xs text-gray-500">
              Hiển thị <b>{filteredTeachers.length}</b> giáo viên
           </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table id="report-table" className="w-full text-left border-collapse border border-gray-300">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2 text-sm w-12 text-center" rowSpan={isWholeYear ? 2 : 1}>STT</th>
              <th className="border p-2 text-sm w-48" rowSpan={isWholeYear ? 2 : 1}>Họ và Tên</th>
              <th className="border p-2 text-sm w-32" rowSpan={isWholeYear ? 2 : 1}>Tổ CM</th>
              <th className="border p-2 text-sm min-w-[300px]" rowSpan={isWholeYear ? 2 : 1}>Chi tiết Giảng dạy</th>
              <th className="border p-2 text-sm w-16 text-center" rowSpan={isWholeYear ? 2 : 1}>
                 {viewMode === 'TOTAL' ? 'Tổng Chuẩn' : 'Chuẩn'}
              </th>
              <th className="border p-2 text-sm w-16 text-center" rowSpan={isWholeYear ? 2 : 1}>
                 {viewMode === 'TOTAL' ? 'Tổng Giảm' : 'Giảm'}
              </th>
              {isWholeYear ? (
                <>
                  <th className="border p-2 text-sm text-center bg-blue-50" colSpan={2}>Học Kỳ 1 {viewMode === 'TOTAL' ? '(Tổng)' : ''}</th>
                  <th className="border p-2 text-sm text-center bg-orange-50" colSpan={2}>Học Kỳ 2 {viewMode === 'TOTAL' ? '(Tổng)' : ''}</th>
                </>
              ) : (
                <>
                  <th className="border p-2 text-sm w-20 text-center">
                    {viewMode === 'TOTAL' ? 'Tổng dạy' : 'Thực dạy'}
                  </th>
                  <th className="border p-2 text-sm w-24 text-center">
                    {viewMode === 'TOTAL' ? 'Tổng Dư/Thiếu' : 'Thừa/Thiếu'}
                  </th>
                </>
              )}
            </tr>
            {isWholeYear && (
                <tr className="bg-gray-50">
                    <th className="border p-2 text-xs text-center w-14 bg-blue-50">Dạy</th>
                    <th className="border p-2 text-xs text-center w-14 bg-blue-50">Dư</th>
                    <th className="border p-2 text-xs text-center w-14 bg-orange-50">Dạy</th>
                    <th className="border p-2 text-xs text-center w-14 bg-orange-50">Dư</th>
                </tr>
            )}
          </thead>
          <tbody>
            {filteredTeachers.length === 0 ? (
              <tr><td colSpan={isWholeYear ? 10 : 8} className="p-4 text-center text-gray-400">Không có dữ liệu phù hợp</td></tr>
            ) : (
              filteredTeachers.sort((a,b) => a.departmentId.localeCompare(b.departmentId)).map((t, index) => {
                const dept = departments.find(d => d.id === t.departmentId);
                const { assigned, reduction, quota, balance, assignedT1, assignedT2, balanceT1, balanceT2 } = getTeacherLoad(t.id, activeTerm);
                
                const relevantAssignments = assignments.filter(a => {
                    if (a.teacherId !== t.id) return false;
                    if (!isWholeYear && a.term !== 'WHOLE_YEAR' && a.term !== activeTerm) return false;
                    if (subjectFilter && a.subjectId !== subjectFilter) return false;
                    return true;
                });

                const assignmentsBySubject: Record<string, Assignment[]> = {};
                relevantAssignments.forEach(a => {
                    if (!assignmentsBySubject[a.subjectId]) assignmentsBySubject[a.subjectId] = [];
                    assignmentsBySubject[a.subjectId].push(a);
                });

                const getBalanceColor = (b: number) => b < 0 ? 'bg-red-50 text-red-700' : b > 0 ? 'bg-yellow-50 text-yellow-700' : 'text-green-700';
                
                const reductionDetails = t.positions.map(p => {
                    const posName = p.type === 'homeroom' ? `CN ${p.homeroomClassId}` : p.name;
                    return `${posName} (${p.reduction})`;
                }).join('; ');

                // --- CALCULATION LOGIC BASED ON VIEW MODE ---
                const dQuota = 19 * multiplier; // Default quota 19
                const dReduction = reduction * multiplier;
                
                // For Whole Year view, we display specific term data
                const dT1_Assigned = assignedT1 * multiplier;
                const dT1_Balance = balanceT1 * multiplier;
                const dT2_Assigned = assignedT2 * multiplier;
                const dT2_Balance = balanceT2 * multiplier;

                // For Single Term view
                const dAssigned = assigned * multiplier;
                const dBalance = balance * multiplier;
                // --------------------------------------------

                return (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="border p-2 text-center text-sm">{index + 1}</td>
                    
                    <td className="border p-2 text-sm font-medium text-gray-900">
                        {t.name}
                    </td>

                    <td className="border p-2 text-xs text-gray-600">{dept?.name}</td>
                    
                    <td className="border p-2 text-sm text-gray-800">
                        {Object.entries(assignmentsBySubject).length === 0 ? (
                            <span className="text-gray-400 italic text-xs">Chưa phân công</span>
                        ) : (
                            Object.entries(assignmentsBySubject).map(([subId, assigns], idx, arr) => {
                                const subjectName = subjects.find(s => s.id === subId)?.name || 'Môn lạ';
                                const text = renderSubjectDetails(assigns);
                                return (
                                    <span key={subId} className="inline-block">
                                        <span className="font-bold">{subjectName}:</span> {text}
                                        {idx < arr.length - 1 && <span className="mx-1.5 text-gray-400">; </span>}
                                    </span>
                                );
                            })
                        )}
                    </td>

                    <td className="border p-2 text-center text-sm">{dQuota}</td>
                    
                    {/* FIXED REDUCTION CELL */}
                    <td className="border p-2 text-center text-sm align-middle">
                        {dReduction > 0 ? (
                            <span style={{ fontSize: '10pt' }}>{reductionDetails}</span>
                        ) : '-'}
                    </td>
                    
                    {isWholeYear ? (
                        <>
                            <td className="border p-2 text-center text-sm font-bold bg-blue-50/30">{dT1_Assigned}</td>
                            <td className={`border p-2 text-center text-sm font-bold ${getBalanceColor(dT1_Balance)}`}>{dT1_Balance}</td>
                            <td className="border p-2 text-center text-sm font-bold bg-orange-50/30">{dT2_Assigned}</td>
                            <td className={`border p-2 text-center text-sm font-bold ${getBalanceColor(dT2_Balance)}`}>{dT2_Balance}</td>
                        </>
                    ) : (
                        <>
                             <td className="border p-2 text-center text-sm font-bold">{dAssigned}</td>
                             <td className={`border p-2 text-center text-sm font-bold ${getBalanceColor(dBalance)}`}>
                               {dBalance}
                             </td>
                        </>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      
      <div className="text-xs text-gray-500 italic mt-2">
         * Ghi chú: Chế độ "Xem Tổng số tiết" sẽ nhân số tiết/tuần với số tuần nhập ở trên để ra tổng quỹ thời gian.
      </div>
    </div>
  );
};