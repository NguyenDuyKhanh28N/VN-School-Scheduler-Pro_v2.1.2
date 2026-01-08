import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  CalendarRange, 
  BarChart3, 
  Settings,
  Menu,
  X
} from 'lucide-react';
import { useStore } from '../store';
import { Term } from '../types';

const NavItem = ({ icon: Icon, label, active, onClick }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg mb-1
      ${active 
        ? 'bg-blue-50 text-blue-700' 
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
  >
    <Icon size={20} />
    <span>{label}</span>
  </button>
);

const TermSelector = () => {
  const { activeTerm, setTerm } = useStore();
  return (
    <div className="bg-white p-2 rounded-lg border border-gray-200 shadow-sm mb-6 flex">
      {[
        { id: 'WHOLE_YEAR', label: 'Cả Năm' },
        { id: 'TERM_1', label: 'Học Kỳ 1' },
        { id: 'TERM_2', label: 'Học Kỳ 2' },
      ].map((t) => (
        <button
          key={t.id}
          onClick={() => setTerm(t.id as Term)}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
            activeTerm === t.id 
              ? 'bg-blue-600 text-white shadow-sm' 
              : 'text-gray-500 hover:bg-gray-100'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
};

export const Layout: React.FC<{ children: React.ReactNode; currentTab: string; setTab: (t: string) => void }> = ({ 
  children, currentTab, setTab 
}) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="h-full flex flex-col p-4">
          <div className="flex items-center space-x-2 px-2 mb-8">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <BookOpen className="text-white" size={20} />
            </div>
            <span className="text-lg font-bold text-gray-800">EduSchedule</span>
          </div>

          <div className="mb-2">
            <p className="px-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Chế độ xem</p>
            <TermSelector />
          </div>

          <nav className="flex-1 space-y-1">
            <NavItem icon={LayoutDashboard} label="Tổng quan" active={currentTab === 'dashboard'} onClick={() => setTab('dashboard')} />
            <NavItem icon={Users} label="Giáo viên" active={currentTab === 'teachers'} onClick={() => setTab('teachers')} />
            <NavItem icon={CalendarRange} label="Phân công" active={currentTab === 'assignments'} onClick={() => setTab('assignments')} />
            <NavItem icon={BarChart3} label="Báo cáo" active={currentTab === 'reports'} onClick={() => setTab('reports')} />
            <NavItem icon={Settings} label="Cấu hình" active={currentTab === 'settings'} onClick={() => setTab('settings')} />
          </nav>

          <div className="pt-4 border-t border-gray-200">
             <div className="px-4 py-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-600 font-medium">Năm học 2025-2026</p>
                <p className="text-xs text-blue-400 mt-1">Định mức chuẩn: 19t/tuần</p>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white border-b border-gray-200 lg:hidden h-16 flex items-center px-4 justify-between">
            <span className="font-bold text-gray-800">EduSchedule</span>
            <button onClick={() => setMobileOpen(true)} className="p-2 rounded-md hover:bg-gray-100">
              <Menu size={24} />
            </button>
        </header>

        <div className="flex-1 overflow-auto p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};