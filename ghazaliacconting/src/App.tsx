/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Wallet, 
  Receipt, 
  Plus, 
  Search, 
  Bell, 
  Settings,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  DollarSign,
  Loader2,
  Trash2,
  BookOpen,
  ChevronDown,
  PlusCircle,
  Phone,
  Menu,
  FileSpreadsheet,
  Download,
  X,
  Pencil
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { Term, Student, TeacherSalary, Expense, Level } from './types';

type Section = 'overview' | 'registration' | 'payroll' | 'expenses';

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [terms, setTerms] = useState<Term[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [salaries, setSalaries] = useState<TeacherSalary[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  const fetchJSON = async (url: string, options?: RequestInit) => {
    const res = await fetch(url, options);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP error! status: ${res.status}, body: ${text.slice(0, 100)}`);
    }
    const contentType = res.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      const text = await res.text();
      throw new TypeError(`Expected JSON, got ${contentType}. Body: ${text.slice(0, 100)}`);
    }
    return await res.json();
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [t, s, sal, exp, l] = await Promise.all([
          fetchJSON('/api/terms'),
          fetchJSON('/api/students'),
          fetchJSON('/api/salaries'),
          fetchJSON('/api/expenses'),
          fetchJSON('/api/levels')
        ]);
        
        const mapId = (arr: any[]) => arr.map(i => ({ ...i, id: i._id || i.id }));

        setTerms(mapId(t));
        setStudents(mapId(s));
        setSalaries(mapId(sal));
        setExpenses(mapId(exp));
        setLevels(mapId(l));
      } catch (err) {
        console.error("Fetch error details:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleAddTerm = async (name: string) => {
    const data = await fetchJSON('/api/terms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, status: 'active', createdAt: Date.now() })
    });
    const newTerm = { ...data, id: data._id || data.id };
    setTerms([newTerm, ...terms]);
  };

  const handleUpdateTerm = async (id: string, name: string) => {
    try {
      await fetchJSON(`/api/terms/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      setTerms(terms.map((t: Term) => t.id === id ? { ...t, name } : t));
    } catch (err) { console.error(err); }
  };

  const handleDeleteTerm = async (id: string) => {
    if (!window.confirm('آیا از حذف این ترم اطمینان دارید؟')) return;
    try {
      const res = await fetch(`/api/terms/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'خطا در حذف ترم');
        return;
      }
      setTerms(terms.filter((t: Term) => t.id !== id));
    } catch (err) { console.error(err); }
  };

  const handleAddStudent = async (studentData: Omit<Student, 'id' | 'debt' | 'status'>) => {
    const debt = studentData.totalPayable - studentData.amountPaid;
    const body = { ...studentData, debt, status: debt === 0 ? 'paid' : 'unpaid' };
    const data = await fetchJSON('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const newStudent = { ...data, id: data._id || data.id };
    setStudents([newStudent, ...students]);
  };

  const handleUpdateStudent = async (id: string, amountPaid: number, receiptUrl?: string) => {
    const data = await fetchJSON(`/api/students/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amountPaid, receiptUrl })
    });
    if (data.success) {
      setStudents(students.map((s: Student) => s.id === id ? { ...s, amountPaid, debt: data.debt, status: data.status, receiptUrl: receiptUrl || s.receiptUrl } : s));
    }
  };

  const handleDeleteStudent = async (id: string) => {
    try {
      await fetchJSON(`/api/students/${id}`, { method: 'DELETE' });
      setStudents(students.filter((s: Student) => s.id !== id));
    } catch (err) {
      console.error(err);
      // alert('خطا در حذف دانشجو');
    }
  };

  const handleBatchStudent = async (studentsList: any[]) => {
    try {
      setIsLoading(true);
      const data = await fetchJSON('/api/students/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentsList)
      });
      if (data.success) {
        // Refresh all students to get the new list with IDs
        const s = await fetchJSON('/api/students');
        setStudents(s.map((i: any) => ({ ...i, id: i._id || i.id })));
        alert(`${studentsList.length} دانشجو با موفقیت به سیستم اضافه شدند.`);
      }
    } catch (err: any) {
      console.error(err);
      alert('خطا در ذخیره‌سازی اطلاعات در سیستم. لطفا اتصال اینترنت و فرمت فایل را بررسی کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSalary = async (id: string) => {
    if (!window.confirm('آیا از حذف این فیش حقوقی اطمینان دارید؟')) return;
    try {
      await fetchJSON(`/api/salaries/${id}`, { method: 'DELETE' });
      setSalaries(salaries.filter((s: TeacherSalary) => s.id !== id));
    } catch (err) { console.error(err); }
  };

  const handleUpdateSalary = async (id: string, updatedData: any) => {
    try {
      await fetchJSON(`/api/salaries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      setSalaries(salaries.map((s: TeacherSalary) => s.id === id ? { ...s, ...updatedData } : s));
    } catch (err) { console.error(err); }
  };

  const handleAddSalary = async (s: any) => {
    try {
      const data = await fetchJSON('/api/salaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s)
      });
      const newSalary = { ...data, id: data._id || data.id };
      setSalaries([newSalary, ...salaries]);
    } catch (err) { console.error(err); }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!window.confirm('آیا از حذف این هزینه اطمینان دارید؟')) return;
    try {
      await fetchJSON(`/api/expenses/${id}`, { method: 'DELETE' });
      setExpenses(expenses.filter((e: Expense) => e.id !== id));
    } catch (err) { console.error(err); }
  };

  const handleUpdateExpense = async (id: string, updatedData: any) => {
    try {
      await fetchJSON(`/api/expenses/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      setExpenses(expenses.map((e: Expense) => e.id === id ? { ...e, ...updatedData } : e));
    } catch (err) { console.error(err); }
  };

  const handleAddExpense = async (e: any) => {
    try {
      const data = await fetchJSON('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(e)
      });
      const newExp = { ...data, id: data._id || data.id };
      setExpenses([newExp, ...expenses]);
    } catch (err) { console.error(err); }
  };

  const handleAddLevel = async (level: Omit<Level, 'id'>) => {
    try {
      const data = await fetchJSON('/api/levels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(level)
      });
      const newLevel = { ...data, id: data._id || data.id };
      setLevels(prev => [...prev, newLevel]);
    } catch (err) { 
      console.error("Error in handleAddLevel:", err);
    }
  };

  const handleDeleteLevel = async (id: string) => {
    try {
      await fetchJSON(`/api/levels/${id}`, { method: 'DELETE' });
      setLevels(levels.filter(l => (l as any)._id !== id && l.id !== id));
    } catch (err) { console.error(err); }
  };

  const navItems = [
    { id: 'overview', label: 'نمای کلی', icon: LayoutDashboard },
    { id: 'registration', label: 'ثبت نام', icon: Users },
    { id: 'payroll', label: 'حقوق و دستمزد', icon: Wallet },
    { id: 'expenses', label: 'هزینه‌ها', icon: Receipt },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="text-red-600 animate-spin" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh text-gray-100 flex overflow-hidden font-sans">
      {/* Sidebar Overlay for Mobile */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 right-0 w-72 liquid-glass border-l lg:border-r lg:border-l-0 border-white/5 flex flex-col z-50 transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}`}>
        <div className="p-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center red-glow">
              <LayoutDashboard className="text-white" size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-glow-red">حسابداری غزال</h1>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-gray-400">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id as Section);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 ${
                  isActive 
                    ? 'bg-red-600/20 text-red-500 border border-red-500/30' 
                    : 'hover:bg-white/5 text-gray-400'
                }`}
              >
                <Icon size={20} />
                <span className="font-medium text-right flex-1">{item.label}</span>
                {isActive && <motion.div layoutId="nav-glow" className="w-1.5 h-1.5 rounded-full bg-red-500 red-glow" />}
              </button>
            );
          })}
        </nav>

        <div className="p-6 mt-auto">
          <div className="liquid-glass p-4 rounded-2xl bg-white/5">
            <p className="text-xs text-gray-500 mb-1 font-mono tracking-wider" dir="ltr">V1.0</p>
            <p className="text-sm font-semibold text-red-400 truncate font-mono" dir="ltr">Designed By v.</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto overflow-x-hidden">
        <header className="sticky top-0 z-10 liquid-glass border-b border-white/5 px-4 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative w-40 lg:w-96 hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-red-500/50 transition-colors text-sm text-right"
                dir="rtl"
              />
            </div>
            <button 
              onClick={() => setShowMobileSearch(!showMobileSearch)} 
              className="sm:hidden p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 relative"
            >
              <Search size={20} />
            </button>
            {showMobileSearch && (
              <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 bg-zinc-900 border border-white/15 rounded-xl py-1 px-2 flex items-center sm:hidden z-25 shadow-2xl">
                <Search size={16} className="text-gray-500 ml-2" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو..."
                  className="w-full bg-transparent border-0 outline-none py-1.5 text-sm text-right text-white"
                  dir="rtl"
                  autoFocus
                />
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2 lg:gap-4">
            <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400">
              <Bell size={20} />
            </button>
            <div className="hidden lg:block w-px h-6 bg-white/10 mx-2" />
            <div className="flex items-center gap-2 lg:gap-3">
              <div className="text-right hidden xs:block">
                <p className="text-sm font-semibold truncate max-w-[80px] lg:max-w-none">ادمین غزال</p>
                <p className="text-[10px] lg:text-xs text-gray-500">مدیر کل</p>
              </div>
              <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-gradient-to-tr from-red-600 to-black border border-white/20" />
            </div>
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 bg-red-600/10 text-red-500 rounded-xl">
              <Menu size={20} />
            </button>
          </div>
        </header>

        <div className="p-4 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <SectionRouter 
                section={activeSection} 
                data={{ terms, students, salaries, expenses, levels, searchQuery }}
                actions={{ 
                  handleAddTerm, 
                  handleUpdateTerm,
                  handleDeleteTerm,
                  handleAddStudent, 
                  handleUpdateStudent, 
                  handleDeleteStudent, 
                  handleBatchStudent, 
                  handleAddSalary,
                  handleUpdateSalary,
                  handleDeleteSalary,
                  handleAddExpense,
                  handleUpdateExpense,
                  handleDeleteExpense,
                  handleAddLevel, 
                  handleDeleteLevel 
                }}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function SectionRouter({ section, data, actions }: any) {
  switch (section) {
    case 'overview': return <OverviewSection data={data} />;
    case 'registration': return (
      <RegistrationSection 
        terms={data.terms} 
        students={data.students} 
        levels={data.levels}
        searchQuery={data.searchQuery}
        onAddTerm={actions.handleAddTerm} 
        onUpdateTerm={actions.handleUpdateTerm}
        onDeleteTerm={actions.handleDeleteTerm}
        onAddStudent={actions.handleAddStudent}
        onUpdateStudent={actions.handleUpdateStudent}
        onDeleteStudent={actions.handleDeleteStudent}
        onBatchStudent={actions.handleBatchStudent}
        onAddLevel={actions.handleAddLevel}
        onDeleteLevel={actions.handleDeleteLevel}
      />
    );
    case 'payroll': return (
      <PayrollSection 
        salaries={data.salaries} 
        terms={data.terms} 
        searchQuery={data.searchQuery}
        onAddSalary={actions.handleAddSalary}
        onUpdateSalary={actions.handleUpdateSalary}
        onDeleteSalary={actions.handleDeleteSalary}
      />
    );
    case 'expenses': return (
      <ExpensesSection 
        expenses={data.expenses} 
        terms={data.terms} 
        searchQuery={data.searchQuery}
        onAddExpense={actions.handleAddExpense}
        onUpdateExpense={actions.handleUpdateExpense}
        onDeleteExpense={actions.handleDeleteExpense}
      />
    );
    default: return null;
  }
}

function OverviewSection({ data }: { data: any }) {
  const [selectedTermId, setSelectedTermId] = useState<string | null>(data.terms?.[0]?.id || null);

  const query = data.searchQuery ? data.searchQuery.trim().toLowerCase() : '';
  const filteredRawStudents = query
    ? data.students.filter((s: any) =>
        s.firstName?.toLowerCase().includes(query) ||
        s.lastName?.toLowerCase().includes(query) ||
        s.phone?.toLowerCase().includes(query) ||
        s.level?.toLowerCase().includes(query)
      )
    : data.students;

  const filteredRawExpenses = query
    ? data.expenses.filter((e: any) =>
        e.title?.toLowerCase().includes(query) ||
        e.category?.toLowerCase().includes(query) ||
        e.date?.toLowerCase().includes(query)
      )
    : data.expenses;

  const filteredRawSalaries = query
    ? data.salaries.filter((s: any) =>
        s.teacherName?.toLowerCase().includes(query) ||
        s.role?.toLowerCase().includes(query) ||
        s.month?.toLowerCase().includes(query)
      )
    : data.salaries;

  const students = selectedTermId && selectedTermId !== 'all' ? filteredRawStudents.filter((s: any) => String(s.termId) === String(selectedTermId)) : filteredRawStudents;
  const expenses = selectedTermId && selectedTermId !== 'all' ? filteredRawExpenses.filter((e: any) => String(e.termId) === String(selectedTermId)) : filteredRawExpenses;
  const salaries = selectedTermId && selectedTermId !== 'all' ? filteredRawSalaries.filter((s: any) => String(s.termId) === String(selectedTermId)) : filteredRawSalaries;

  const totalIncome = Math.max(0, students.reduce((acc: number, s: any) => acc + (Number(s.amountPaid) || 0), 0));
  const totalExpenses = Math.max(0, expenses.reduce((acc: number, e: any) => acc + (Number(e.amount) || 0), 0));
  const totalPayroll = Math.max(0, salaries.reduce((acc: number, s: any) => acc + (Number(s.amount) || 0), 0));
  const totalDebt = Math.max(0, students.reduce((acc: number, s: any) => acc + (Number(s.debt) || 0), 0));

  const handleExportExcel = () => {
    const overviewData = [
      { 'عنوان': 'درآمد کل', 'مبلغ (تومان)': totalIncome },
      { 'عنوان': 'هزینه‌ها', 'مبلغ (تومان)': totalExpenses },
      { 'عنوان': 'حقوق پرداختنی', 'مبلغ (تومان)': totalPayroll },
      { 'عنوان': 'جمع مبالغ قابل دریافت', 'مبلغ (تومان)': totalDebt },
    ];

    const salariesData = salaries.map((s: any) => ({
      'نام استاد': s.teacherName || '',
      'نقش': s.role || '',
      'مبلغ (تومان)': s.amount || 0,
      'بابت ماه': s.month || '',
      'وضعیت پرداخت': s.status === 'paid' ? 'پرداخت شده' : 'پرداخت نشده'
    }));

    const studentsData = students.map((s: any) => ({
      'نام': s.firstName || '',
      'نام خانوادگی': s.lastName || '',
      'سطح/دوره': s.level || '',
      'شماره تماس': s.phone || '',
      'نوع کلاس': s.classType || '',
      'کل شهریه': s.totalPayable || 0,
      'مبلغ پرداختی': s.amountPaid || 0,
      'بدهی': s.debt || 0,
      'وضعیت تسویه': s.status === 'paid' ? 'تسویه شده' : 'بدهکار'
    }));

    const expensesData = expenses.map((e: any) => ({
      'عنوان': e.title || '',
      'دسته بندی': e.category || '',
      'مبلغ (تومان)': e.amount || 0,
      'تاریخ': e.date || ''
    }));

    const wb = XLSX.utils.book_new();
    const wsOverview = XLSX.utils.json_to_sheet(overviewData);
    const wsSalaries = XLSX.utils.json_to_sheet(salariesData);
    const wsStudents = XLSX.utils.json_to_sheet(studentsData);
    const wsExpenses = XLSX.utils.json_to_sheet(expensesData);

    XLSX.utils.book_append_sheet(wb, wsOverview, 'نمای کلی');
    XLSX.utils.book_append_sheet(wb, wsSalaries, 'حقوق دستمزد');
    XLSX.utils.book_append_sheet(wb, wsStudents, 'ثبت نام');
    XLSX.utils.book_append_sheet(wb, wsExpenses, 'هزینه ها');

    const termName = selectedTermId && selectedTermId !== 'all' 
      ? data.terms.find((t: any) => String(t.id) === String(selectedTermId))?.name || 'گزارش'
      : 'همه_ترم_ها';
      
    XLSX.writeFile(wb, `Ghazal_Report_${termName.replace(/\s+/g, '_')}.xlsx`);
  };

  const stats = [
    { label: 'درآمد کل', value: totalIncome, icon: TrendingUp, color: 'text-green-500' },
    { label: 'هزینه‌ها', value: totalExpenses, icon: TrendingDown, color: 'text-red-500' },
    { label: 'حقوق پرداختنی', value: totalPayroll, icon: Wallet, color: 'text-blue-500' },
    { label: 'جمع مبالغ قابل دریافت', value: totalDebt, icon: DollarSign, color: 'text-orange-500' },
  ];

  return (
    <div className="space-y-6 lg:space-y-12" dir="rtl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-glow-red">داشبورد مدیریتی</h2>
          <p className="text-gray-400 mt-2 text-sm lg:text-base">خلاصه وضعیت مالی لحظه‌ای غزال</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto">
          <button 
            onClick={handleExportExcel}
            className="flex justify-center items-center gap-2 bg-green-600/20 text-green-500 hover:bg-green-600/30 px-4 py-2 rounded-xl transition-colors border border-green-500/20 whitespace-nowrap"
          >
            <Download size={20} />
            <span>خروجی اکسل</span>
          </button>
          <select 
            value={selectedTermId || 'all'}
            onChange={(e) => setSelectedTermId(e.target.value)}
            className="bg-zinc-800 border border-white/20 rounded-xl py-2 px-4 focus:border-red-500/50 outline-none text-white cursor-pointer min-w-[200px]"
          >
            <option value="all" className="bg-zinc-900">همه ترم‌ها</option>
            {data.terms.map((t: any) => (
              <option key={t.id} value={t.id} className="bg-zinc-900">{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              key={i} 
              className="liquid-glass p-6 rounded-3xl border border-white/5 hover:border-red-500/20 transition-all group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-xl bg-white/5 group-hover:scale-110 transition-transform ${stat.color}`}>
                  <Icon size={24} />
                </div>
              </div>
              <p className="text-gray-400 text-xs lg:text-sm mb-1">{stat.label}</p>
              <h3 className="text-xl lg:text-2xl font-bold tracking-tight">{stat.value.toLocaleString()} <span className="text-[10px] font-normal text-gray-500">تومان</span></h3>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 liquid-glass p-6 lg:p-8 rounded-[2rem] border border-white/5 min-h-[300px] lg:min-h-[400px]">
          <h4 className="text-xl font-bold mb-8">نمای کلی ثبت‌نام</h4>
          <div className="w-full h-48 lg:h-64 flex items-end gap-4 lg:gap-8 px-4 justify-around mt-8">
             {[
               { label: 'کل دانش‌آموزان', value: students.length, color: 'from-blue-600/40 to-blue-500/10 border-blue-500/20 text-blue-400' },
               { label: 'تسویه‌شده', value: students.filter((s:any) => s.status === 'paid').length, color: 'from-green-600/40 to-green-500/10 border-green-500/20 text-green-400' },
               { label: 'بدهکار', value: students.filter((s:any) => s.status === 'unpaid').length, color: 'from-red-600/40 to-red-500/10 border-red-500/20 text-red-400' }
             ].map((item, i, arr) => {
               const maxVal = Math.max(arr[0].value, 1);
               const heightPct = (item.value / maxVal) * 100;
               return (
                 <div key={i} className="flex-1 flex flex-col items-center gap-4 h-full justify-end">
                   <div className={`text-xl lg:text-3xl font-bold ${item.color.split(' ').pop()}`}>{item.value} <span className="text-xs font-normal text-gray-500">نفر</span></div>
                   <motion.div 
                     initial={{ height: 0 }}
                     animate={{ height: `${heightPct}%` }}
                     transition={{ delay: i * 0.1, duration: 1 }}
                     className={`w-full max-w-[120px] bg-gradient-to-t ${item.color.split(' ').slice(0, 3).join(' ')} rounded-t-lg border-x border-t`}
                   />
                   <span className="text-xs lg:text-sm text-gray-400 font-medium whitespace-nowrap">{item.label}</span>
                 </div>
               );
             })}
          </div>
        </div>

        <div className="liquid-glass p-6 lg:p-8 rounded-[2rem] border border-white/5">
          <h4 className="text-xl font-bold mb-6">تراکنش‌های اخیر</h4>
          <div className="space-y-4">
            {students.length === 0 && expenses.length === 0 ? (
              <div className="text-center py-12 flex flex-col items-center gap-4">
                <Receipt className="text-gray-600" size={32} />
                <p className="text-sm text-gray-500">تراکنشی یافت نشد</p>
              </div>
            ) : (
              <div className="w-full space-y-4">
                {[...students, ...expenses].slice(-6).reverse().map((item: any, i: number) => (
                  <div key={item.id || i} className="flex justify-between items-center text-sm border-b border-white/5 pb-3">
                    <div className="flex flex-col">
                      <span className="text-gray-300 font-medium truncate max-w-[120px]">{item.firstName ? `${item.firstName} ${item.lastName}` : item.title}</span>
                      <span className="text-[10px] text-gray-500">{item.level || item.category}</span>
                    </div>
                    <span className={item.firstName ? "text-green-500 font-bold" : "text-red-500 font-bold"}>
                      {item.firstName ? `+${(Number(item.amountPaid) || 0).toLocaleString()}` : `-${(Number(item.amount) || 0).toLocaleString()}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RegistrationSection({ terms, students: rawStudents, levels, searchQuery, onAddTerm, onUpdateTerm, onDeleteTerm, onAddStudent, onUpdateStudent, onDeleteStudent, onBatchStudent, onAddLevel, onDeleteLevel }: any) {
  const [showAddTerm, setShowAddTerm] = useState(false);
  const [editingTerm, setEditingTerm] = useState<Term | null>(null);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [showAddLevel, setShowAddLevel] = useState(false);
  const [view, setView] = useState<'students' | 'levels'>('students');
  const [selectedLevelInfo, setSelectedLevelInfo] = useState<{name: string, fee: number} | null>(null);
  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [showTermMenu, setShowTermMenu] = useState(false);
  const [visiblePhoneId, setVisiblePhoneId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [classTypeFilter, setClassTypeFilter] = useState<'all' | 'حضوری' | 'آنلاین' | 'منتورینگ' | 'آلمانی' | 'خصوصی'>('all');
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const query = searchQuery ? searchQuery.trim().toLowerCase() : '';
  const students = query
    ? rawStudents.filter((s: Student) =>
        s.firstName?.toLowerCase().includes(query) ||
        s.lastName?.toLowerCase().includes(query) ||
        s.phone?.toLowerCase().includes(query) ||
        s.level?.toLowerCase().includes(query) ||
        s.classType?.toLowerCase().includes(query)
      )
    : rawStudents;

  const selectedTerm = terms.find((t: Term) => t.id === selectedTermId) || terms[0];
  
  useEffect(() => {
    if (!selectedTermId && terms.length > 0) {
      setSelectedTermId(terms[0].id);
    }
  }, [terms, selectedTermId]);

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!selectedTermId) {
      alert('لطفا ابتدا یک ترم را انتخاب کنید');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet) as any[];

        const studentsToImport = json.map(row => {
          const firstName = row['نام'] || row['First Name'] || '';
          const lastName = row['نام خانوادگی'] || row['Last Name'] || '';
          const levelName = row['سطح'] || row['Level'] || '';
          const phone = row['شماره تماس'] || row['Phone'] || '';
          const classType = row['نوع کلاس'] || row['Class Type'] || 'حضوری';
          const amountPaid = Number(row['مبلغ پرداختی'] || row['Paid Amount'] || 0);
          
          const level = levels.find((l: any) => l.name === levelName);
          const totalPayable = level ? level.fee : 0;
          const debt = totalPayable - amountPaid;
          const status = debt <= 0 ? 'paid' : 'unpaid';

          return {
            firstName,
            lastName,
            level: levelName,
            phone: String(phone),
            classType,
            totalPayable,
            amountPaid,
            debt,
            status,
            termId: selectedTermId
          };
        }).filter(s => s.firstName && s.lastName);

        if (studentsToImport.length > 0) {
          onBatchStudent(studentsToImport);
        } else {
          alert('هیچ دانشجوی معتبری در فایل یافت نشد. لطفا ستون‌های "نام"، "نام خانوادگی" و "سطح" را چک کنید.');
        }
      } catch (err) {
        console.error(err);
        alert('خطا در خواندن فایل اکسل');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'نام': 'مثال: علی',
        'نام خانوادگی': 'مثال: محمدی',
        'سطح': 'مثال: Elementary 1',
        'نوع کلاس': 'حضوری / آنلاین / منتورینگ / آلمانی',
        'شماره تماس': '09121234567',
        'مبلغ پرداختی': 500000
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
    XLSX.writeFile(workbook, "ghazal_import_template.xlsx");
  };

  return (
    <div className="space-y-6 lg:space-y-8" dir="rtl">
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-6">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-glow-red uppercase">مدیریت ثبت‌نام</h2>
          <p className="text-gray-400 mt-2 text-sm lg:text-base">تعریف ترم، سطوح آموزشی و دانشجویان</p>
        </div>
        <div className="flex flex-wrap gap-2 lg:gap-4">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImportExcel} 
            accept=".xlsx, .xls, .csv" 
            className="hidden" 
          />
          <button 
            onClick={() => setView(view === 'students' ? 'levels' : 'students')} 
            className={`flex-1 lg:flex-none px-4 lg:px-6 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all text-sm ${view === 'levels' ? 'bg-red-600 shadow-[0_0_20px_rgba(255,0,0,0.3)]' : 'bg-white/10 hover:bg-white/20'}`}
          >
            {view === 'levels' ? <Users size={18} /> : <BookOpen size={18} />}
            {view === 'levels' ? 'دانشجویان' : 'سطوح و شهریه'}
          </button>
          
          {view === 'students' ? (
            <>
              <button 
                onClick={handleDownloadTemplate} 
                className="flex-1 lg:flex-none lg:bg-white/5 border border-white/10 px-4 lg:px-6 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-white/10 transition-all text-sm text-blue-400"
                title="دانلود فایل اکسل نمونه"
              >
                <Download size={18} /> نمونه
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()} 
                className="flex-1 lg:flex-none lg:bg-white/5 border border-white/10 px-4 lg:px-6 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-white/10 transition-all text-sm text-green-500"
              >
                <FileSpreadsheet size={18} /> آپلود اطلاعات
              </button>
              <div className="relative flex-1 lg:flex-none">
                <button 
                  onClick={() => setShowTermMenu(!showTermMenu)} 
                  className="w-full lg:bg-white/5 border border-white/10 px-4 lg:px-6 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-white/10 transition-all text-sm min-w-[120px]"
                >
                  <ChevronDown size={18} className={`transition-transform ${showTermMenu ? 'rotate-180' : ''}`} />
                  {selectedTerm ? selectedTerm.name : 'انتخاب ترم'}
                </button>
                
                <AnimatePresence>
                  {showTermMenu && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full right-0 mt-2 w-full sm:w-56 liquid-glass border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden"
                    >
                      <div className="max-h-60 overflow-y-auto py-2 custom-scrollbar">
                        {terms.map((term: Term) => (
                          <div key={term.id} className="group/item flex items-center justify-between hover:bg-white/5 transition-colors">
                            <button 
                              onClick={() => {
                                setSelectedTermId(term.id);
                                setShowTermMenu(false);
                              }}
                              className={`flex-1 text-right px-4 py-3 text-sm flex items-center justify-between ${selectedTermId === term.id ? 'text-red-500 font-bold' : 'text-gray-300'}`}
                            >
                              <span>{term.name}</span>
                              {selectedTermId === term.id && <div className="w-1.5 h-1.5 rounded-full bg-red-600 shadow-[0_0_10px_rgba(255,0,0,0.5)]" />}
                            </button>
                            <div className="flex items-center gap-1 px-2 opacity-0 group-hover/item:opacity-100 transition-opacity">
                              <button 
                                onClick={(e) => { e.stopPropagation(); setEditingTerm(term); setShowTermMenu(false); }} 
                                className="p-1 hover:bg-white/10 rounded-lg text-blue-500"
                                title="ویرایش"
                              >
                                <Pencil size={12} />
                              </button>
                              <button 
                                onClick={(e) => { e.stopPropagation(); onDeleteTerm(term.id); }} 
                                className="p-1 hover:bg-white/10 rounded-lg text-red-500"
                                title="حذف"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button 
                        onClick={() => {
                          setShowAddTerm(true);
                          setShowTermMenu(false);
                        }}
                        className="w-full text-right px-4 py-4 text-sm bg-red-600/10 text-red-500 font-bold border-t border-white/5 hover:bg-red-600/20 transition-all flex items-center gap-2"
                      >
                        <PlusCircle size={16} />
                        <span>افزودن ترم جدید...</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <button onClick={() => setShowAddStudent(true)} className="flex-1 lg:flex-none bg-red-600 px-4 lg:px-6 py-3 rounded-2xl font-bold red-glow flex items-center justify-center gap-2 hover:bg-red-700 transition-all text-sm">
                <Plus size={18} /> دانشجو
              </button>
            </>
          ) : (
            <button onClick={() => setShowAddLevel(true)} className="w-full lg:w-auto bg-red-600 px-6 py-3 rounded-2xl font-bold red-glow flex items-center justify-center gap-2 hover:bg-red-700 transition-all text-sm">
              <Plus size={18} /> افزودن سطح آموزشی
            </button>
          )}
        </div>
      </div>

      {view === 'levels' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          <AnimatePresence>
            {levels.map((level: Level) => (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                key={level.id || (level as any)._id} 
                className="liquid-glass p-6 rounded-[2rem] relative group border border-white/5"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-red-600/20 text-red-500 flex items-center justify-center">
                    <BookOpen size={24} />
                  </div>
                  <button 
                    onClick={() => onDeleteLevel((level as any)._id || level.id)}
                    className="p-2 lg:opacity-0 lg:group-hover:opacity-100 hover:bg-red-500/10 text-red-500 rounded-xl transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <h3 className="text-xl font-bold">{level.name}</h3>
                <p className="text-2xl font-black mt-2 text-glow-red">{level.fee.toLocaleString()} <span className="text-[10px] font-normal text-gray-400">تومان</span></p>
                <p className="text-[10px] text-gray-500 mt-6 border-t border-white/5 pt-4">شهریه استاندارد این سطح ثبت در سیستم</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="liquid-glass p-4 lg:p-8 rounded-[2.5rem] overflow-hidden border border-white/5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <h4 className="text-xl font-bold">لیست دانشجویان</h4>
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">وضعیت:</span>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="bg-zinc-800 border border-white/20 rounded-xl py-1.5 px-3 text-xs outline-none focus:border-red-500/50 transition-colors text-white cursor-pointer"
                  >
                    <option value="all" className="bg-zinc-900 text-white">همه وضعیت‌ها</option>
                    <option value="paid" className="bg-zinc-900 text-white">تسویه شده</option>
                    <option value="unpaid" className="bg-zinc-900 text-white">بدهکار</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">نوع کلاس:</span>
                  <select 
                    value={classTypeFilter}
                    onChange={(e) => setClassTypeFilter(e.target.value as any)}
                    className="bg-zinc-800 border border-white/20 rounded-xl py-1.5 px-3 text-xs outline-none focus:border-red-500/50 transition-colors text-white cursor-pointer"
                  >
                    <option value="all" className="bg-zinc-900 text-white">همه کلاس‌ها</option>
                    <option value="حضوری" className="bg-zinc-900 text-white">حضوری</option>
                    <option value="آنلاین" className="bg-zinc-900 text-white">آنلاین</option>
                    <option value="منتورینگ" className="bg-zinc-900 text-white">منتورینگ</option>
                    <option value="آلمانی" className="bg-zinc-900 text-white">آلمانی</option>
                    <option value="خصوصی" className="bg-zinc-900 text-white">خصوصی</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto -mx-4 px-4 lg:mx-0 lg:px-0">
              <table className="w-full text-right border-separate border-spacing-y-2 min-w-[700px]">
                <thead>
                  <tr className="text-gray-500 text-[10px] uppercase font-bold tracking-widest pl-4">
                    <th className="pb-2 pr-4 text-right">نام دانشجو</th>
                    <th className="pb-2 text-right">سطح</th>
                    <th className="pb-2 text-center">نوع کلاس</th>
                    <th className="pb-2 text-center">شهریه کل</th>
                    <th className="pb-2 text-center">پرداخت شده</th>
                    <th className="pb-2 text-center">مانده بدهی</th>
                    <th className="pb-2 text-center">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {students
                    .filter((s: Student) => !selectedTermId || String(s.termId) === String(selectedTermId))
                    .filter((s: Student) => statusFilter === 'all' || s.status === statusFilter)
                    .filter((s: Student) => classTypeFilter === 'all' || s.classType === classTypeFilter)
                    .reverse()
                    .map((s: Student) => (
                    <tr key={s.id} className="bg-white/2 hover:bg-white/5 transition-colors group">
                      <td className="py-4 pr-4 rounded-r-2xl font-semibold">
                        <div className="flex items-center gap-3">
                          <span className="text-sm lg:text-base">{s.firstName} {s.lastName}</span>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setVisiblePhoneId(visiblePhoneId === s.id ? null : s.id);
                            }}
                            className="p-1.5 hover:bg-white/10 rounded-lg text-gray-500 hover:text-red-500 transition-all relative"
                          >
                            <Phone size={14} />
                            <AnimatePresence>
                              {visiblePhoneId === s.id && (
                                <motion.div 
                                  initial={{ opacity: 0, scale: 0.9, x: 20 }}
                                  animate={{ opacity: 1, scale: 1, x: 0 }}
                                  exit={{ opacity: 0, scale: 0.9, x: 20 }}
                                  className="absolute left-full mr-2 top-0 bg-red-600 text-white px-3 py-1 rounded-xl text-xs whitespace-nowrap shadow-2xl z-40 font-mono ring-2 ring-white/10"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {s.phone || 'ثبت نشده'}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </button>
                          {s.receiptUrl && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedReceipt(s.receiptUrl || null);
                              }}
                              className="p-1.5 hover:bg-white/10 rounded-lg text-gray-500 hover:text-green-500 transition-all cursor-pointer"
                              title="مشاهده رسید"
                            >
                              <Receipt size={14} />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingStudent(s);
                            }}
                            className="p-1.5 hover:bg-white/10 rounded-lg text-gray-500 hover:text-blue-500 transition-all cursor-pointer"
                            title="ویرایش پرداخت"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteStudent(s.id);
                            }}
                            className="p-1.5 hover:bg-white/10 rounded-lg text-gray-500 hover:text-red-500 transition-all cursor-pointer"
                            title="حذف دانشجو"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                      <td className="py-4 text-gray-400 text-sm">{s.level}</td>
                      <td className="py-4 text-center">
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                          s.classType === 'حضوری' ? 'bg-blue-500/10 text-blue-500' : 
                          s.classType === 'آنلاین' ? 'bg-purple-500/10 text-purple-500' : 
                          s.classType === 'منتورینگ' ? 'bg-orange-500/10 text-orange-500' : 
                          s.classType === 'خصوصی' ? 'bg-emerald-500/10 text-emerald-500' : 
                          'bg-pink-500/10 text-pink-500'
                        }`}>
                          {s.classType || 'نامشخص'}
                        </span>
                      </td>
                      <td className="py-4 text-center font-mono text-xs">{s.totalPayable.toLocaleString()}</td>
                      <td className="py-4 text-center font-mono text-xs text-green-500">{s.amountPaid.toLocaleString()}</td>
                      <td className="py-4 text-center font-mono text-xs text-red-500">{s.debt.toLocaleString()}</td>
                      <td className="py-4 rounded-l-2xl text-center">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${s.status === 'paid' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                          {s.status === 'paid' ? 'تسویه' : 'بدهکار'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {students
                .filter((s: Student) => !selectedTermId || String(s.termId) === String(selectedTermId))
                .filter((s: Student) => statusFilter === 'all' || s.status === statusFilter)
                .filter((s: Student) => classTypeFilter === 'all' || s.classType === classTypeFilter)
                .length === 0 && (
                <div className="py-12 text-center text-gray-500 italic text-sm">هیچ دانشجویی با این فیلترها یافت نشد.</div>
              )}
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {editingStudent && (
          <Modal title={`ویرایش پرداخت: ${editingStudent.firstName} ${editingStudent.lastName}`} onClose={() => setEditingStudent(null)}>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              
              let receiptUrl = '';
              const file = f.get('receipt') as File;
              if (file && file.size > 0) {
                receiptUrl = await new Promise((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(reader.result as string);
                  reader.readAsDataURL(file);
                });
              }

              await onUpdateStudent(
                editingStudent.id,
                Number(f.get('p')),
                receiptUrl || undefined
              );
              setEditingStudent(null);
            }} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 px-1">کل شهریه (تومان)</label>
                <div className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 opacity-50 cursor-not-allowed">
                  {editingStudent.totalPayable.toLocaleString()}
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 px-1">مبلغ پرداخت شده (تومان)</label>
                <input name="p" type="number" required defaultValue={editingStudent.amountPaid} placeholder="تومان" className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none" />
              </div>

              <div className="space-y-1 mt-2">
                <label className="text-[10px] text-gray-500 px-1">آپلود رسید جدید (اختیاری)</label>
                <input name="receipt" type="file" accept="image/*" className="w-full bg-zinc-800 border border-white/20 rounded-xl py-2 px-3 focus:border-red-500/50 outline-none text-xs text-gray-400 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 transition-all cursor-pointer" />
              </div>

              {editingStudent.receiptUrl && (
                <div className="pt-2">
                  <label className="text-[10px] text-gray-500 px-1 block mb-2">رسید فعلی</label>
                  <img src={editingStudent.receiptUrl} alt="Receipt" className="h-24 rounded-lg object-contain bg-white/5 p-1 border border-white/10" />
                </div>
              )}

              <button type="submit" className="w-full bg-red-600 py-3 rounded-xl font-bold red-glow mt-4 shadow-xl">ذخیره تغییرات</button>
            </form>
          </Modal>
        )}
        {selectedReceipt && (
          <Modal title="مشاهده رسید" onClose={() => setSelectedReceipt(null)}>
            <div className="flex justify-center p-4">
              <img src={selectedReceipt} alt="Receipt" className="max-w-full max-h-[60vh] rounded-xl object-contain" />
            </div>
          </Modal>
        )}
        {showAddLevel && (
          <Modal title="افزودن سطح و شهریه" onClose={() => setShowAddLevel(false)}>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await onAddLevel({
                name: f.get('name') as string,
                fee: Number(f.get('fee'))
              });
              setShowAddLevel(false);
            }} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-gray-500 px-1">نام سطح آموزشی</label>
                <input name="name" required placeholder="Pre-Intermediate 1" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-gray-500 px-1">مبلغ شهریه پایه (تومان)</label>
                <input name="fee" type="number" required placeholder="۱,۵۰۰,۰۰۰" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none" />
              </div>
              <button type="submit" className="w-full bg-red-600 py-3 rounded-xl font-bold red-glow mt-2 shadow-lg">ذخیره سطح</button>
            </form>
          </Modal>
        )}
        {showAddTerm && (
          <Modal title="افزودن ترم جدید" onClose={() => setShowAddTerm(false)}>
            <form onSubmit={async (e) => {
              e.preventDefault();
              await onAddTerm((e.currentTarget.elements.namedItem('name') as HTMLInputElement).value);
              setShowAddTerm(false);
            }} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-gray-500 px-1">نام ترم</label>
                <input name="name" required placeholder="بهار ۱۴۰۳" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none" />
              </div>
              <button type="submit" className="w-full bg-red-600 py-3 rounded-xl font-bold red-glow mt-2 shadow-lg">ثبت ترم</button>
            </form>
          </Modal>
        )}
        {editingTerm && (
          <Modal title="ویرایش ترم" onClose={() => setEditingTerm(null)}>
            <form onSubmit={async (e) => {
              e.preventDefault();
              await onUpdateTerm(editingTerm.id, (e.currentTarget.elements.namedItem('name') as HTMLInputElement).value);
              setEditingTerm(null);
            }} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs text-gray-500 px-1">نام ترم</label>
                <input name="name" required defaultValue={editingTerm.name} placeholder="بهار ۱۴۰۳" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none" />
              </div>
              <button type="submit" className="w-full bg-red-600 py-3 rounded-xl font-bold red-glow mt-2 shadow-lg">بروزرسانی ترم</button>
            </form>
          </Modal>
        )}
        {showAddStudent && (
          <Modal title="ثبت‌نام دانشجو" onClose={() => setShowAddStudent(false)}>
            <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (isSubmitting) return;
                  
                  const f = new FormData(e.currentTarget);
                  const tid = f.get('tid') as string;
                  const lv = f.get('lv') as string;

                  if (!tid) {
                    alert('لطفا ابتدا یک ترم انتخاب کنید. اگر ترمی وجود ندارد، ابتدا آن را بسازید.');
                    return;
                  }
                  if (!lv) {
                    alert('لطفا یک سطح انتخاب کنید.');
                    return;
                  }

                  setIsSubmitting(true);
                  try {
                    let receiptUrl = '';
                    const file = f.get('receipt') as File;
                    if (file && file.size > 0) {
                      receiptUrl = await new Promise((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onloadend = () => resolve(reader.result as string);
                        reader.onerror = reject;
                        reader.readAsDataURL(file);
                      });
                    }

                    await onAddStudent({
                      firstName: f.get('f') as string,
                      lastName: f.get('l') as string,
                      level: lv,
                      classType: f.get('ct') as any,
                      phone: f.get('ph') as string,
                      totalPayable: Number(f.get('t')),
                      amountPaid: Number(f.get('p')),
                      termId: tid,
                      receiptUrl
                    });
                    setShowAddStudent(false);
                  } catch (err: any) {
                    console.error('Registration Error:', err);
                    alert('خطا در ثبت دانشجو: ' + (err.message || 'خطای نامشخص'));
                  } finally {
                    setIsSubmitting(false);
                  }
                }} className="space-y-4 max-h-[60vh] overflow-y-auto px-1 custom-scrollbar">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 px-1">نام</label>
                      <input name="f" required placeholder="علی" className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 px-1">نام خانوادگی</label>
                      <input name="l" required placeholder="محمدی" className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 px-1">شماره تماس (اختیاری)</label>
                    <input name="ph" placeholder="۰۹۱۲..." className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none text-left" dir="ltr" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-500 px-1">نوع کلاس</label>
                    <select name="ct" required className="w-full bg-zinc-800 border border-white/20 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none text-white cursor-pointer">
                      <option value="حضوری" className="bg-zinc-900">حضوری</option>
                      <option value="آنلاین" className="bg-zinc-900">آنلاین</option>
                      <option value="منتورینگ" className="bg-zinc-900">منتورینگ</option>
                      <option value="آلمانی" className="bg-zinc-900">آلمانی</option>
                      <option value="خصوصی" className="bg-zinc-900">خصوصی</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 px-1">انتخاب ترم</label>
                      <select name="tid" required defaultValue={selectedTermId || ''} className="w-full bg-zinc-800 border border-white/20 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none text-white cursor-pointer">
                        <option value="" disabled className="bg-zinc-900 text-gray-500">انتخاب ترم...</option>
                        {terms.map((t: Term) => <option key={t.id} value={t.id} className="bg-zinc-900">{t.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 px-1">انتخاب سطح</label>
                      <select 
                        name="lv" 
                        required 
                        onChange={(e) => {
                          const level = levels.find((l: Level) => l.name === e.target.value);
                          if (level) setSelectedLevelInfo({ name: level.name, fee: level.fee });
                        }}
                        className="w-full bg-zinc-800 border border-white/20 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none text-white cursor-pointer"
                      >
                        <option value="" className="bg-zinc-900 text-gray-400">انتخاب سطح...</option>
                        {levels.map((l: Level) => <option key={l.id || (l as any)._id} value={l.name} className="bg-zinc-900">{l.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 px-1">شهریه کل</label>
                      <input 
                        name="t" 
                        type="number" 
                        required 
                        placeholder="تومان" 
                        defaultValue={selectedLevelInfo?.fee || ''}
                        className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none" 
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-gray-500 px-1">مبلغ پرداختی</label>
                      <input name="p" type="number" required placeholder="تومان" className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-3 focus:border-red-500/50 outline-none" />
                    </div>
                  </div>
                  <div className="space-y-1 mt-2">
                    <label className="text-[10px] text-gray-500 px-1">آپلود رسید (اختیاری)</label>
                    <input name="receipt" type="file" accept="image/*" className="w-full bg-zinc-800 border border-white/20 rounded-xl py-2 px-3 focus:border-red-500/50 outline-none text-xs text-gray-400 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 transition-all cursor-pointer" />
                  </div>
                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className={`w-full py-3 rounded-xl font-bold mt-4 shadow-xl transition-all ${isSubmitting ? 'bg-gray-600 cursor-not-allowed' : 'bg-red-600 red-glow hover:bg-red-700'}`}
                  >
                    {isSubmitting ? 'در حال ثبت...' : 'ثبت نهایی دانشجو'}
                  </button>
                </form>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

function PayrollSection({ salaries: rawSalaries, terms, searchQuery, onAddSalary, onUpdateSalary, onDeleteSalary }: any) {
  const [showAddSalary, setShowAddSalary] = useState(false);
  const [editingSalary, setEditingSalary] = useState<TeacherSalary | null>(null);
  const [selectedTermId, setSelectedTermId] = useState<string | null>(terms?.[0]?.id || null);
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const query = searchQuery ? searchQuery.trim().toLowerCase() : '';
  const allSalaries = query
    ? rawSalaries.filter((s: TeacherSalary) =>
        s.teacherName?.toLowerCase().includes(query) ||
        s.role?.toLowerCase().includes(query) ||
        s.month?.toLowerCase().includes(query) ||
        s.status?.toLowerCase().includes(query)
      )
    : rawSalaries;

  const salaries = selectedTermId && selectedTermId !== 'all' ? allSalaries.filter((s: any) => String(s.termId) === String(selectedTermId)) : allSalaries;

  const handleProcessSalary = async (e: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const f = new FormData(e.currentTarget);
      const tId = f.get('tId') as string;
      
      let receiptUrl = (isEdit && editingSalary?.receiptUrl) || '';
      const file = f.get('receipt') as File;
      if (file && file.size > 0) {
        receiptUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }

      const salaryData = {
        teacherName: f.get('n') as string,
        role: f.get('r') as string,
        amount: Number(f.get('a')),
        month: f.get('m') as string,
        status: f.get('s') as string || 'unpaid',
        termId: tId,
        receiptUrl
      };

      if (isEdit && editingSalary) {
        await onUpdateSalary(editingSalary.id, salaryData);
        setEditingSalary(null);
      } else {
        await onAddSalary(salaryData);
        setShowAddSalary(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 lg:space-y-8" dir="rtl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 border-b border-white/5 pb-6">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-glow-red uppercase tracking-wide">حقوق و دستمزد</h2>
          <p className="text-gray-400 mt-2 text-sm">مدیریت فیش‌های قانونی اساتید غزال</p>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <select 
            value={selectedTermId || 'all'}
            onChange={(e) => setSelectedTermId(e.target.value)}
            className="flex-1 sm:flex-none bg-zinc-800 border border-white/20 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none text-white cursor-pointer min-w-[150px]"
          >
            <option value="all" className="bg-zinc-900">همه ترم‌ها</option>
            {terms.map((t: any) => (
              <option key={t.id} value={t.id} className="bg-zinc-900">{t.name}</option>
            ))}
          </select>
          <button onClick={() => setShowAddSalary(true)} className="flex-1 sm:flex-none bg-red-600 px-6 py-3 rounded-2xl font-bold red-glow flex items-center justify-center gap-2 hover:bg-red-700 transition-all text-sm">
            <Plus size={18} /> صدور فیش جدید
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
        <div className="lg:col-span-3 liquid-glass p-6 lg:p-8 rounded-[2rem] border border-white/5 order-2 lg:order-1">
          <h4 className="text-xl font-bold mb-6">لیست فیش‌های صادره</h4>
          <div className="space-y-4 max-h-[500px] overflow-y-auto custom-scrollbar pl-2">
            {salaries.length === 0 ? (
               <div className="text-center py-20 bg-white/2 rounded-3xl border border-dashed border-white/10">
                 <Wallet className="mx-auto text-gray-700 mb-4" size={40} />
                 <p className="text-gray-500 text-sm italic">هنوز هیچ فیش حقوقی صادر نشده است.</p>
               </div>
            ) : (
              salaries.map((s: TeacherSalary) => (
                <div key={s.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 bg-white/5 rounded-2xl border border-white/5 hover:border-red-500/20 transition-all group">
                  <div className="flex items-center gap-4 mb-3 sm:mb-0">
                    <div className="w-10 h-10 rounded-xl bg-red-600/10 text-red-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Users size={18} />
                    </div>
                    <div>
                      <p className="font-bold text-base">{s.teacherName}</p>
                      <p className="text-[10px] text-gray-500 uppercase tracking-widest">{s.role || s.month} • {terms.find((t:any) => String(t.id) === String(s.termId))?.name || 'نامشخص'}</p>
                    </div>
                  </div>
                  <div className="w-full sm:w-auto flex justify-between sm:items-center gap-4">
                    <div className="sm:text-left">
                      <p className="font-mono font-bold text-sm lg:text-base">{s.amount.toLocaleString()} <span className="text-[10px] font-normal text-gray-500">تومان</span></p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg inline-block mt-1 ${s.status === 'paid' ? 'bg-green-500/10 text-green-500' : 'bg-orange-500/10 text-orange-500'}`}>
                        {s.status === 'paid' ? 'پرداخت شده' : 'در نوبت پرداخت'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {s.receiptUrl && (
                        <button onClick={() => setSelectedReceipt(s.receiptUrl || null)} className="p-2 hover:bg-white/10 rounded-lg text-green-500" title="مشاهده رسید">
                          <Receipt size={16} />
                        </button>
                      )}
                      <button onClick={() => setEditingSalary(s)} className="p-2 hover:bg-white/10 rounded-lg text-blue-500" title="ویرایش">
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => onDeleteSalary(s.id)} className="p-2 hover:bg-white/10 rounded-lg text-red-500" title="حذف">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="lg:col-span-2 space-y-6 order-1 lg:order-2">
          <div className="liquid-glass p-8 rounded-[2rem] flex flex-col items-center justify-center text-center border border-white/5 min-h-[250px] relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-8 opacity-5 -mr-4 -mt-4 group-hover:scale-125 transition-transform duration-700">
               <Wallet size={120} />
             </div>
             <div className="w-16 h-16 rounded-3xl bg-red-600/20 text-red-600 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(220,38,38,0.2)]">
               <TrendingUp size={32} />
             </div>
             <h4 className="text-gray-400 text-sm font-medium">مجموع هزینه‌های دفتری اساتید</h4>
             <h3 className="text-3xl lg:text-4xl font-black mt-4 text-glow-red tracking-tight">{salaries.reduce((a: number, b: any) => a + b.amount, 0).toLocaleString()} <span className="text-xs font-normal text-gray-500">تومان</span></h3>
             <div className="mt-8 flex gap-2">
               <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
               <p className="text-[10px] text-gray-500 uppercase tracking-widest">گزارش لحظه‌ای سیستم غزال</p>
             </div>
          </div>
          <div className="liquid-glass p-6 rounded-[2rem] border border-white/5 text-center">
            <p className="text-xs text-gray-500 mb-2">تعداد فیش‌های ثبت شده این دوره</p>
            <p className="text-2xl font-bold">{salaries.length} <span className="text-xs font-normal">عدد</span></p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {(showAddSalary || editingSalary) && (
          <Modal title={editingSalary ? "ویرایش فیش حقوقی" : "صدور فیش حقوقی"} onClose={() => { setShowAddSalary(false); setEditingSalary(null); }}>
             <form onSubmit={(e) => handleProcessSalary(e, !!editingSalary)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">نام و نام خانوادگی استاد</label>
                  <input name="n" required defaultValue={editingSalary?.teacherName} placeholder="استاد علوی" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 outline-none focus:border-red-500/50" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">سمت / دپارتمان</label>
                  <input name="r" defaultValue={editingSalary?.role} placeholder="مدیر گروه زبان" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 outline-none focus:border-red-500/50" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">انتخاب ترم</label>
                  <select name="tId" required defaultValue={editingSalary?.termId || (selectedTermId && selectedTermId !== 'all' ? selectedTermId : '')} className="w-full bg-zinc-800 border border-white/20 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none text-white cursor-pointer">
                    <option value="" disabled className="bg-zinc-900 text-gray-500">انتخاب ترم...</option>
                    {terms.map((t: any) => <option key={t.id} value={t.id} className="bg-zinc-900">{t.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">وضعیت پرداخت</label>
                  <select name="s" required defaultValue={editingSalary?.status || 'unpaid'} className="w-full bg-zinc-800 border border-white/20 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none text-white cursor-pointer">
                    <option value="unpaid" className="bg-zinc-900">در نوبت پرداخت</option>
                    <option value="paid" className="bg-zinc-900">پرداخت شده</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">مبلغ خالص دریافتی (تومان)</label>
                  <input name="a" type="number" required defaultValue={editingSalary?.amount} placeholder="۱۲,۰۰۰,۰۰۰" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 outline-none focus:border-red-500/50 font-mono" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">توضیحات / ماه</label>
                  <input name="m" defaultValue={editingSalary?.month} placeholder="اردیبهشت ۱۴۰۳" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 outline-none focus:border-red-500/50" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 px-1">آپلود رسید پرداخت (اختیاری)</label>
                <input name="receipt" type="file" accept="image/*" className="w-full bg-zinc-800 border border-white/20 rounded-xl py-2 px-3 focus:border-red-500/50 outline-none text-xs text-gray-400 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 transition-all cursor-pointer" />
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full bg-red-600 py-3 rounded-xl font-bold red-glow mt-2 shadow-xl hover:bg-red-700 disabled:opacity-50">
                {isSubmitting ? "در حال ثبت..." : (editingSalary ? "ذخیره تغییرات" : "تایید و صدور فیش")}
              </button>
            </form>
          </Modal>
        )}
        {selectedReceipt && (
          <Modal title="مشاهده رسید" onClose={() => setSelectedReceipt(null)}>
            <div className="flex justify-center p-4">
              <img src={selectedReceipt} alt="Receipt" className="max-w-full max-h-[60vh] rounded-xl object-contain shadow-2xl" />
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

function ExpensesSection({ expenses: rawExpenses, terms, searchQuery, onAddExpense, onUpdateExpense, onDeleteExpense }: any) {
  const [showAdd, setShowAdd] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [selectedTermId, setSelectedTermId] = useState<string | null>(terms?.[0]?.id || null);
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const query = searchQuery ? searchQuery.trim().toLowerCase() : '';
  const allExpenses = query
    ? rawExpenses.filter((e: Expense) =>
        e.title?.toLowerCase().includes(query) ||
        e.category?.toLowerCase().includes(query) ||
        e.date?.toLowerCase().includes(query)
      )
    : rawExpenses;

  const expenses = selectedTermId && selectedTermId !== 'all' ? allExpenses.filter((e: any) => String(e.termId) === String(selectedTermId)) : allExpenses;

  const handleProcessExpense = async (e: React.FormEvent<HTMLFormElement>, isEdit: boolean) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const f = new FormData(e.currentTarget);
      const tId = f.get('tId') as string;
      
      let receiptUrl = (isEdit && editingExpense?.receiptUrl) || '';
      const file = f.get('receipt') as File;
      if (file && file.size > 0) {
        receiptUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }

      const expenseData = {
        title: f.get('t') as string,
        category: f.get('c') as string,
        amount: Number(f.get('a')),
        date: editingExpense?.date || new Date().toLocaleDateString('fa-IR'),
        termId: tId,
        receiptUrl
      };

      if (isEdit && editingExpense) {
        await onUpdateExpense(editingExpense.id, expenseData);
        setEditingExpense(null);
      } else {
        await onAddExpense(expenseData);
        setShowAdd(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 lg:space-y-8" dir="rtl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 border-b border-white/5 pb-6">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-glow-red uppercase">مدیریت مخارج</h2>
          <p className="text-gray-400 mt-2 text-sm">ثبت و بایگانی هزینه‌های جاری آموزشگاه</p>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <select 
            value={selectedTermId || 'all'}
            onChange={(e) => setSelectedTermId(e.target.value)}
            className="flex-1 sm:flex-none bg-zinc-800 border border-white/20 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none text-white cursor-pointer min-w-[150px]"
          >
            <option value="all" className="bg-zinc-900">همه ترم‌ها</option>
            {terms.map((t: any) => (
              <option key={t.id} value={t.id} className="bg-zinc-900">{t.name}</option>
            ))}
          </select>
          <button onClick={() => setShowAdd(true)} className="flex-1 sm:flex-none bg-red-600 px-6 py-3 rounded-2xl font-bold red-glow flex items-center justify-center gap-2 hover:bg-red-700 transition-all text-sm">
            <Plus size={18} /> ثبت تنخواه جدید
          </button>
        </div>
      </div>
      <div className="liquid-glass rounded-[2rem] overflow-hidden border border-white/5 shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right min-w-[600px]">
            <thead>
              <tr className="bg-white/5 text-gray-500 text-[10px] uppercase font-bold tracking-[0.2em]">
                <th className="px-8 py-5 font-medium">عنوان هزینه</th>
                <th className="px-8 py-5 font-medium">دسته‌بندی</th>
                <th className="px-8 py-5 font-medium text-center">مبلغ پرداختی</th>
                <th className="px-8 py-5 font-medium text-center">ترم / تاریخ</th>
                <th className="px-8 py-5 font-medium text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {expenses.length === 0 ? (
                 <tr><td colSpan={5} className="px-8 py-20 text-center text-gray-500 italic">هنوز هزینه‌ای در این دوره ثبت نشده است.</td></tr>
              ) : (
                expenses.map((e: Expense) => (
                  <tr key={e.id} className="hover:bg-white/2 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-red-600/10 text-red-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Receipt size={14} />
                        </div>
                        <span className="font-bold">{e.title}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5"><span className="bg-white/5 px-3 py-1 rounded-full text-[10px] border border-white/5 font-medium">{e.category}</span></td>
                    <td className="px-8 py-5 text-center font-mono font-bold text-red-500 text-base">{e.amount.toLocaleString()} <span className="text-[10px] font-normal opacity-50">تومان</span></td>
                    <td className="px-8 py-5 text-gray-400 text-xs font-mono text-center">
                      <div>{e.date}</div>
                      <div className="text-[10px] text-gray-500 mt-1 font-sans">{terms.find((t:any) => String(t.id) === String(e.termId))?.name || 'نامشخص'}</div>
                    </td>
                    <td className="px-8 py-5 text-center">
                      <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                         {e.receiptUrl && (
                           <button onClick={() => setSelectedReceipt(e.receiptUrl || null)} className="p-2 hover:bg-white/10 rounded-lg text-green-500" title="مشاهده رسید">
                             <Receipt size={16} />
                           </button>
                         )}
                         <button onClick={() => setEditingExpense(e)} className="p-2 hover:bg-white/10 rounded-lg text-blue-500" title="ویرایش">
                           <Pencil size={16} />
                         </button>
                         <button onClick={() => onDeleteExpense(e.id)} className="p-2 hover:bg-white/10 rounded-lg text-red-500" title="حذف">
                           <Trash2 size={16} />
                         </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {(showAdd || editingExpense) && (
          <Modal title={editingExpense ? "ویرایش هزینه" : "ثبت هزینه جدید"} onClose={() => { setShowAdd(false); setEditingExpense(null); }}>
             <form onSubmit={(e) => handleProcessExpense(e, !!editingExpense)} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 px-1">شرح هزینه</label>
                <input name="t" required defaultValue={editingExpense?.title} placeholder="خرید ملزومات دفتری" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 outline-none focus:border-red-500/50" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 px-1">انتخاب ترم</label>
                <select name="tId" required defaultValue={editingExpense?.termId || (selectedTermId && selectedTermId !== 'all' ? selectedTermId : '')} className="w-full bg-zinc-800 border border-white/20 rounded-xl py-3 px-4 focus:border-red-500/50 outline-none text-white cursor-pointer">
                  <option value="" disabled className="bg-zinc-900 text-gray-500">انتخاب ترم...</option>
                  {terms.map((t: any) => <option key={t.id} value={t.id} className="bg-zinc-900">{t.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">دسته‌بندی</label>
                  <input name="c" required defaultValue={editingExpense?.category} placeholder="ملزومات / قبوض / تعمیرات" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 outline-none focus:border-red-500/50" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-500 px-1">مبلغ فاکتور (تومان)</label>
                  <input name="a" type="number" required defaultValue={editingExpense?.amount} placeholder="تومان" className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 outline-none focus:border-red-500/50 font-mono" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-gray-500 px-1">آپلود رسید / فاکتور (اختیاری)</label>
                <input name="receipt" type="file" accept="image/*" className="w-full bg-zinc-800 border border-white/20 rounded-xl py-2 px-3 focus:border-red-500/50 outline-none text-xs text-gray-400 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-semibold file:bg-white/10 file:text-white hover:file:bg-white/20 transition-all cursor-pointer" />
              </div>
              <button type="submit" disabled={isSubmitting} className="w-full bg-red-600 py-3 rounded-xl font-bold red-glow mt-4 shadow-xl hover:bg-red-700 disabled:opacity-50">
                {isSubmitting ? "در حال ثبت..." : (editingExpense ? "ذخیره تغییرات" : "ثبت در سیستم دفتری")}
              </button>
            </form>
          </Modal>
        )}
        {selectedReceipt && (
          <Modal title="مشاهده رسید" onClose={() => setSelectedReceipt(null)}>
            <div className="flex justify-center p-4">
              <img src={selectedReceipt} alt="Receipt" className="max-w-full max-h-[60vh] rounded-xl object-contain shadow-2xl" />
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string, children: React.ReactNode, onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }} 
        onClick={onClose} 
        className="absolute inset-0 bg-black/90 backdrop-blur-md" 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="liquid-glass w-full max-w-lg p-6 lg:p-10 rounded-[2.5rem] relative z-10 border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden"
        dir="rtl"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-600 to-transparent opacity-50" />
        
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-xl lg:text-2xl font-black text-glow-red uppercase tracking-widest">{title}</h3>
            <div className="h-1 w-12 bg-red-600 mt-1 rounded-full" />
          </div>
          <button 
            onClick={onClose} 
            className="p-3 bg-white/5 hover:bg-red-600 hover:text-white rounded-2xl text-gray-400 transition-all group scale-90 lg:scale-100"
          >
            <Plus size={24} className="rotate-45 group-hover:rotate-135 transition-transform duration-500" />
          </button>
        </div>
        
        <div className="relative">
          {children}
        </div>
      </motion.div>
    </div>
  );
}
