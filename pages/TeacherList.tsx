import React, { useState } from 'react';
import { useStore } from '../store';
import { Edit2, Trash2, Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { TeacherModal } from '../components/TeacherModal';

export const TeacherList = () => {
  const { teachers, departments, removeTeacher, getTeacherLoad, activeTerm } = useStore();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deptFilter, setDeptFilter] = useState('');

  const filteredTeachers = deptFilter 
    ? teachers.filter(t => t.departmentId === deptFilter)
    : teachers;

  const handleEdit = (id: string) => {
    setEditId(id);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Bạn có chắc muốn xóa giáo viên này?')) {
      removeTeacher(id);
    }
  };

  const handleAdd = () => {
    setEditId(null);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Danh sách Giáo viên</h2>
        <div className="flex space-x-3 w-full sm:w-auto">
          <select 
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
          >
            <option value="">Tất cả các tổ</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <button onClick={handleAdd} className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition shadow-sm">
            <Plus size={18} />
            <span>Thêm GV</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Họ và Tên</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Tổ CM</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Kiêm nhiệm</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-center">Định mức</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-center">Thực dạy ({activeTerm === 'WHOLE_YEAR' ? 'Năm' : activeTerm === 'TERM_1' ? 'HK1' : 'HK2'})</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-center">Cân đối</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-400">Chưa có giáo viên nào</td>
                </tr>
              ) : (
                filteredTeachers.map(t => {
                  const dept = departments.find(d => d.id === t.departmentId);
                  const { quota, assigned, balance } = getTeacherLoad(t.id, activeTerm);
                  
                  let balanceColor = 'text-green-600';
                  let BalanceIcon = CheckCircle;
                  if (balance < -0.5) { balanceColor = 'text-red-500'; BalanceIcon = AlertCircle; }
                  else if (balance > 0.5) { balanceColor = 'text-orange-500'; BalanceIcon = AlertCircle; }

                  return (
                    <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">{t.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{dept?.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {t.positions.length > 0 ? (
                          <div className="flex flex-col gap-1">
                            {t.positions.map(p => (
                              <span key={p.id} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                                {p.name} {p.homeroomClassId ? `(${p.homeroomClassId})` : ''}
                              </span>
                            ))}
                          </div>
                        ) : <span className="text-gray-400">-</span>}
                      </td>
                      <td className="px-6 py-4 text-sm text-center font-semibold text-gray-700">{quota}</td>
                      <td className="px-6 py-4 text-sm text-center font-bold text-blue-600">{assigned}</td>
                      <td className={`px-6 py-4 text-sm text-center font-bold flex items-center justify-center gap-1 ${balanceColor}`}>
                        {Math.abs(balance) < 0.1 ? 'Đủ' : (balance > 0 ? `+${balance}` : balance)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end space-x-2">
                          <button onClick={() => handleEdit(t.id)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16} /></button>
                          <button onClick={() => handleDelete(t.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      <TeacherModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} editId={editId} />
    </div>
  );
};