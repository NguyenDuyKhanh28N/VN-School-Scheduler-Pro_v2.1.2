import React, { useState, useEffect } from 'react';
import { useStore } from '../store';
import { Teacher, Position } from '../types';
import { X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editId?: string | null;
}

// Updated definition to ensure unique types for selection
const POSITIONS = [
  { type: 'homeroom', name: 'Chủ nhiệm', defaultRed: 4 },
  { type: 'dept_leader', name: 'Tổ trưởng', defaultRed: 3 },
  { type: 'dept_deputy', name: 'Tổ phó', defaultRed: 1 },
  { type: 'party', name: 'Bí thư Chi bộ', defaultRed: 3 },
  { type: 'union', name: 'Chủ tịch công đoàn', defaultRed: 2 },
  { type: 'other', name: 'Khác', defaultRed: 0 },
];

export const TeacherModal: React.FC<Props> = ({ isOpen, onClose, editId }) => {
  const { departments, classes, addTeacher, updateTeacher, teachers } = useStore();
  const [name, setName] = useState('');
  const [deptId, setDeptId] = useState('');
  const [positions, setPositions] = useState<Position[]>([]);

  // Local state for adding a position
  const [newPosType, setNewPosType] = useState('homeroom');
  const [newPosClass, setNewPosClass] = useState('');
  const [newPosName, setNewPosName] = useState('Chủ nhiệm');
  const [newPosRed, setNewPosRed] = useState(4);

  useEffect(() => {
    if (isOpen) {
      if (editId) {
        const t = teachers.find(x => x.id === editId);
        if (t) {
          setName(t.name);
          setDeptId(t.departmentId);
          setPositions(t.positions);
        }
      } else {
        setName('');
        setDeptId('');
        setPositions([]);
      }
    }
  }, [isOpen, editId, teachers]);

  const handleAddPosition = () => {
    const pos: Position = {
      id: Date.now().toString(),
      type: newPosType as any,
      name: newPosName,
      reduction: Number(newPosRed),
      homeroomClassId: newPosType === 'homeroom' ? newPosClass : undefined
    };
    setPositions([...positions, pos]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !deptId) return;

    const teacherData: Teacher = {
      id: editId || Date.now().toString(),
      name,
      departmentId: deptId,
      positions,
      baseQuota: 19
    };

    if (editId) updateTeacher(teacherData);
    else addTeacher(teacherData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-lg text-gray-800">{editId ? 'Sửa Giáo viên' : 'Thêm Giáo viên'}</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-full"><X size={20} /></button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          <form id="teacherForm" onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
              <input required type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none" 
                value={name} onChange={e => setName(e.target.value)} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tổ chuyên môn</label>
              <select required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none"
                value={deptId} onChange={e => setDeptId(e.target.value)}>
                <option value="">-- Chọn tổ --</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>

            <div className="border-t pt-4">
              <label className="block text-sm font-medium text-gray-900 mb-2">Chức vụ & Kiêm nhiệm</label>
              
              {/* List existing positions */}
              <div className="space-y-2 mb-4">
                {positions.map(p => (
                  <div key={p.id} className="flex justify-between items-center bg-blue-50 px-3 py-2 rounded text-sm">
                    <div>
                      <span className="font-medium text-blue-900">{p.name}</span>
                      {p.homeroomClassId && <span className="ml-2 text-blue-700">Lớp {p.homeroomClassId}</span>}
                      <span className="ml-2 text-gray-500">(-{p.reduction} tiết)</span>
                    </div>
                    <button type="button" onClick={() => setPositions(positions.filter(x => x.id !== p.id))} className="text-red-500 hover:text-red-700 font-bold">×</button>
                  </div>
                ))}
              </div>

              {/* Add new position UI */}
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <select className="border border-gray-300 rounded px-2 py-1 text-sm bg-white text-gray-900" value={newPosType} 
                    onChange={e => {
                      const t = e.target.value;
                      setNewPosType(t);
                      const def = POSITIONS.find(p => p.type === t);
                      if (def) {
                        setNewPosName(def.name);
                        setNewPosRed(def.defaultRed);
                      }
                    }}>
                    {POSITIONS.map(p => <option key={p.type} value={p.type}>{p.name}</option>)}
                  </select>
                  {newPosType === 'homeroom' ? (
                    <select className="border border-gray-300 rounded px-2 py-1 text-sm bg-white text-gray-900" value={newPosClass} onChange={e => setNewPosClass(e.target.value)}>
                      <option value="">Chọn lớp...</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  ) : (
                    <input className="border border-gray-300 rounded px-2 py-1 text-sm bg-white text-gray-900" placeholder="Tên chức vụ" value={newPosName} onChange={e => setNewPosName(e.target.value)} />
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <input type="number" className="border border-gray-300 rounded px-2 py-1 text-sm w-20 bg-white text-gray-900" placeholder="Số tiết" value={newPosRed} onChange={e => setNewPosRed(Number(e.target.value))} />
                  <span className="text-xs text-gray-500">Tiết giảm</span>
                  <button type="button" onClick={handleAddPosition} className="ml-auto bg-blue-600 text-white text-xs px-3 py-1.5 rounded hover:bg-blue-700">Thêm</button>
                </div>
              </div>
            </div>
          </form>
        </div>

        <div className="p-4 border-t bg-gray-50 flex justify-end space-x-3">
          <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg text-sm font-medium">Hủy</button>
          <button form="teacherForm" type="submit" className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg text-sm font-medium">Lưu Thông Tin</button>
        </div>
      </div>
    </div>
  );
};
