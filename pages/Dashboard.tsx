import React from 'react';
import { useStore } from '../store';
import { Users, GraduationCap, Calendar, TrendingUp } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

export const Dashboard = () => {
  const { teachers, classes, assignments, departments, activeTerm, getTeacherLoad } = useStore();

  const totalTeachers = teachers.length;
  const totalClasses = classes.length;
  // Filter assignments based on active Term for the count
  const activeAssignmentsCount = assignments.filter(a => activeTerm === 'WHOLE_YEAR' ? a.term === 'WHOLE_YEAR' : (a.term === 'WHOLE_YEAR' || a.term === activeTerm)).length;

  // Calculate teacher load status
  let under = 0;
  let ok = 0;
  let over = 0;

  teachers.forEach(t => {
    const { balance } = getTeacherLoad(t.id, activeTerm);
    if (balance < -2) under++; // Missing more than 2 periods
    else if (balance > 2) over++; // Over more than 2 periods
    else ok++;
  });

  const statusData = [
    { name: 'Thiếu tiết', value: under, color: '#EF4444' }, // Red
    { name: 'Đủ chuẩn', value: ok, color: '#10B981' }, // Green
    { name: 'Thừa tiết', value: over, color: '#F59E0B' }, // Orange
  ];

  const StatCard = ({ icon: Icon, label, value, color }: any) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center space-x-4">
      <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
        <Icon className={color.replace('bg-', 'text-')} size={24} />
      </div>
      <div>
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <h3 className="text-2xl font-bold text-gray-800">{value}</h3>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard ({activeTerm === 'WHOLE_YEAR' ? 'Cả năm' : activeTerm === 'TERM_1' ? 'Học kỳ 1' : 'Học kỳ 2'})</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard icon={Users} label="Tổng Giáo viên" value={totalTeachers} color="bg-blue-600" />
        <StatCard icon={GraduationCap} label="Tổng Lớp học" value={totalClasses} color="bg-purple-600" />
        <StatCard icon={Calendar} label="Phân công (lượt)" value={activeAssignmentsCount} color="bg-orange-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Load Status Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Tình trạng phân công giáo viên</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={80} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Distribution */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Nhân sự theo Tổ chuyên môn</h3>
          <div className="h-64 flex flex-col justify-center space-y-3 overflow-y-auto">
            {departments.map(d => {
              const count = teachers.filter(t => t.departmentId === d.id).length;
              const percent = totalTeachers > 0 ? (count / totalTeachers) * 100 : 0;
              return (
                <div key={d.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-gray-700">{d.name}</span>
                    <span className="text-gray-500">{count} GV</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${percent}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};