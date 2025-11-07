
import React, { useState, useEffect, createContext, useContext, useMemo, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useLocalStorage } from './hooks/useLocalStorage';
import { View, UserSettings, OvertimeEntry, Expense } from './types';
import { generateMonthlyReport } from './services/pdfService';
import { Sun, Moon, LayoutDashboard, History, PlusCircle, Settings as SettingsIcon, Download, Share2, Eye, EyeOff, Lock, Home, BarChart2, DollarSign, List } from 'lucide-react';

// --- TYPES & DEFAULTS ---
const defaultSettings: UserSettings = {
  monthlySalary: 30000,
  dailyWorkHours: 8,
  overtimeRateMultiplier: 1.5,
  pin: '',
  name: '',
};

interface AppContextType {
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
  overtimeEntries: OvertimeEntry[];
  setOvertimeEntries: React.Dispatch<React.SetStateAction<OvertimeEntry[]>>;
  expenses: Expense[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  currentMonthEntries: OvertimeEntry[];
  currentMonthExpenses: Expense[];
  selectedDate: Date;
  setSelectedDate: React.Dispatch<React.SetStateAction<Date>>;
  getHourlyRate: () => { normal: number, overtime: number };
}

const AppContext = createContext<AppContextType | null>(null);
const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within an AppProvider");
  return context;
};

// --- HELPER COMPONENTS ---

const Card: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white dark:bg-gray-800 rounded-xl shadow-md p-4 sm:p-6 ${className}`}>
    {children}
  </div>
);

const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }> = ({ children, className = '', variant = 'primary', ...props }) => {
  const baseClasses = 'px-4 py-2 rounded-lg font-semibold transition-transform transform active:scale-95 flex items-center justify-center gap-2';
  const variantClasses = variant === 'primary' 
    ? 'bg-primary-600 text-white hover:bg-primary-700' 
    : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600';
  return <button className={`${baseClasses} ${variantClasses} ${className}`} {...props}>{children}</button>;
};

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input {...props} className={`w-full p-2 border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 rounded-md focus:ring-2 focus:ring-primary-500 focus:outline-none ${props.className}`} />
);

const Modal: React.FC<{ isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
};


// --- VIEW COMPONENTS ---

const PinLockScreen: React.FC<{ onUnlock: () => void, hasPin: boolean }> = ({ onUnlock, hasPin }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [showPin, setShowPin] = useState(false);
  const { settings } = useAppContext();

  const handlePinSubmit = () => {
    if (pin === settings.pin) {
      onUnlock();
    } else {
      setError('ভুল পিন!');
      setPin('');
    }
  };

  useEffect(() => {
    if (!hasPin) {
      onUnlock();
    }
  }, [hasPin, onUnlock]);
  
  if (!hasPin) return null;

  return (
    <div className="h-screen w-screen flex flex-col justify-center items-center bg-gray-100 dark:bg-gray-900 p-4">
        <Lock className="w-16 h-16 text-primary-500 mb-4"/>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-2">অ্যাপ লক করা আছে</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">আপনার পিন দিয়ে আনলক করুন</p>
      <div className="w-full max-w-xs space-y-4">
        <div className="relative">
            <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                maxLength={4}
                className="w-full p-4 text-center text-2xl tracking-[1em] bg-gray-200 dark:bg-gray-700 rounded-md focus:ring-2 focus:ring-primary-500 focus:outline-none"
                placeholder="••••"
                onKeyUp={(e) => e.key === 'Enter' && handlePinSubmit()}
            />
            <button type="button" onClick={() => setShowPin(!showPin)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-sm leading-5">
                {showPin ? <EyeOff className="h-5 w-5 text-gray-500" /> : <Eye className="h-5 w-5 text-gray-500" />}
            </button>
        </div>
        {error && <p className="text-red-500 text-center">{error}</p>}
        <Button onClick={handlePinSubmit} className="w-full text-lg">আনলক</Button>
      </div>
    </div>
  );
};

const Header: React.FC<{ title: string }> = ({ title }) => {
    const [isDark, setIsDark] = useLocalStorage('darkTheme', false);

    useEffect(() => {
        if (isDark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDark]);

    return (
        <header className="bg-white dark:bg-gray-800 shadow-md p-4 flex justify-between items-center sticky top-0 z-10">
            <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">{title}</h1>
            <button onClick={() => setIsDark(!isDark)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                {isDark ? <Sun className="text-yellow-400"/> : <Moon className="text-gray-700"/>}
            </button>
        </header>
    );
};

const BottomNav: React.FC<{ currentView: View, setView: (view: View) => void }> = ({ currentView, setView }) => {
    const navItems = [
        { view: View.DASHBOARD, icon: Home, label: 'ড্যাশবোর্ড' },
        { view: View.HISTORY, icon: BarChart2, label: 'হিস্টোরি' },
        { view: View.TRACKER, icon: PlusCircle, label: 'ট্র্যাকার' },
        { view: View.SETTINGS, icon: SettingsIcon, label: 'সেটিংস' },
    ];
    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 shadow-[0_-2px_5px_rgba(0,0,0,0.1)] flex justify-around p-2">
            {navItems.map(item => (
                <button
                    key={item.view}
                    onClick={() => setView(item.view)}
                    className={`flex flex-col items-center w-full p-1 rounded-md transition-colors ${currentView === item.view ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400 hover:text-primary-500 dark:hover:text-primary-300'}`}
                >
                    <item.icon className="w-6 h-6 mb-1"/>
                    <span className="text-xs font-medium">{item.label}</span>
                </button>
            ))}
        </nav>
    );
};

const BalanceSummaryCard = () => {
    const { settings, currentMonthEntries, currentMonthExpenses } = useAppContext();
    const totalOvertimePay = useMemo(() => currentMonthEntries.reduce((acc, curr) => acc + curr.pay, 0), [currentMonthEntries]);
    const totalIncome = settings.monthlySalary + totalOvertimePay;
    const totalExpenses = useMemo(() => currentMonthExpenses.reduce((acc, curr) => acc + curr.amount, 0), [currentMonthExpenses]);
    const balance = totalIncome - totalExpenses;

    return (
        <Card className="bg-gradient-to-br from-primary-600 to-primary-800 text-white">
            <h2 className="text-lg font-bold mb-1">অবশিষ্ট ব্যালেন্স</h2>
            <p className="text-4xl font-extrabold mb-4">৳{balance.toLocaleString('bn-BD')}</p>
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div>
                    <p className="opacity-80">মোট আয়</p>
                    <p className="font-bold">৳{totalIncome.toLocaleString('bn-BD')}</p>
                </div>
                <div>
                    <p className="opacity-80">মোট খরচ</p>
                    <p className="font-bold">৳{totalExpenses.toLocaleString('bn-BD')}</p>
                </div>
                 <div>
                    <p className="opacity-80">ওভারটাইম আয়</p>
                    <p className="font-bold">৳{totalOvertimePay.toLocaleString('bn-BD')}</p>
                </div>
            </div>
        </Card>
    );
};

const OvertimeCalculatorCard = () => {
    const { getHourlyRate } = useAppContext();
    const [hours, setHours] = useState(1);
    const { normal, overtime } = getHourlyRate();
    const totalPay = hours * overtime;

    return (
        <Card>
            <h2 className="text-lg font-bold mb-4 text-gray-800 dark:text-gray-200">ওভারটাইম ক্যালকুলেটর</h2>
            <div className="flex items-center gap-4 mb-4">
                <label className="text-gray-600 dark:text-gray-400">ঘন্টা:</label>
                <Input type="number" value={hours} onChange={e => setHours(parseFloat(e.target.value) || 0)} className="max-w-[100px]" />
            </div>
            <div className="text-center bg-primary-50 dark:bg-primary-900/50 p-4 rounded-lg">
                <p className="text-gray-600 dark:text-gray-300">আনুমানিক আয়</p>
                <p className="text-3xl font-bold text-primary-600 dark:text-primary-400">৳{totalPay.toFixed(2)}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">আপনার প্রতি ঘন্টার ওভারটাইম রেট ৳{overtime.toFixed(2)}</p>
            </div>
        </Card>
    );
};

const Dashboard = () => {
    const { settings } = useAppContext();
    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-200">স্বাগতম, {settings.name || 'ব্যবহারকারী'}!</h1>
            <BalanceSummaryCard />
            <OvertimeCalculatorCard />
        </div>
    );
};

const HistoryView = () => {
    const { settings, currentMonthEntries, currentMonthExpenses, selectedDate, setSelectedDate } = useAppContext();

    const chartData = useMemo(() => {
        const dataMap = new Map<string, number>();
        currentMonthEntries.forEach(entry => {
            const day = new Date(entry.date).getDate();
            const dayStr = day.toString();
            dataMap.set(dayStr, (dataMap.get(dayStr) || 0) + entry.hours);
        });
        return Array.from(dataMap.entries()).map(([day, hours]) => ({ day, hours })).sort((a,b) => parseInt(a.day) - parseInt(b.day));
    }, [currentMonthEntries]);

    const handleMonthChange = (offset: number) => {
        setSelectedDate(prev => {
            const newDate = new Date(prev);
            newDate.setMonth(newDate.getMonth() + offset);
            return newDate;
        });
    };

    const handleExport = () => {
        generateMonthlyReport(settings, currentMonthEntries, currentMonthExpenses, selectedDate);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <Button onClick={() => handleMonthChange(-1)} variant="secondary">পূর্ববর্তী মাস</Button>
                <h2 className="text-xl font-bold text-center text-gray-800 dark:text-gray-200">{selectedDate.toLocaleString('bn-BD', { month: 'long', year: 'numeric' })}</h2>
                <Button onClick={() => handleMonthChange(1)} variant="secondary">পরবর্তী মাস</Button>
            </div>

            <Card>
                <h3 className="text-lg font-bold mb-4">মাসিক ওভারটাইম চার্ট</h3>
                <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <Tooltip contentStyle={{ backgroundColor: '#333', border: 'none' }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#8884d8' }}/>
                        <Bar dataKey="hours" fill="#3b82f6" name="ওভারটাইম ঘন্টা" />
                    </BarChart>
                </ResponsiveContainer>
            </Card>

            <Card>
                 <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">ওভারটাইম লগ</h3>
                    <Button onClick={handleExport} variant="secondary" className="text-sm">
                        <Download className="w-4 h-4" /> PDF ডাউনলোড
                    </Button>
                </div>
                <div className="max-h-60 overflow-y-auto">
                    {currentMonthEntries.length === 0 ? <p className="text-center text-gray-500 py-4">এই মাসে কোনো ওভারটাইম এন্ট্রি নেই।</p> : (
                    <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                        {currentMonthEntries.map(entry => (
                            <li key={entry.id} className="py-3 flex justify-between items-center">
                                <div>
                                    <p className="font-semibold">{new Date(entry.date).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' })}</p>
                                    <p className="text-sm text-gray-500">{entry.hours} ঘন্টা</p>
                                </div>
                                <p className="font-bold text-green-600 dark:text-green-400">+৳{entry.pay.toFixed(2)}</p>
                            </li>
                        ))}
                    </ul>
                    )}
                </div>
            </Card>
        </div>
    );
};

const TrackerView = () => {
    const { overtimeEntries, setOvertimeEntries, expenses, setExpenses, getHourlyRate } = useAppContext();
    const [isOvertimeModalOpen, setOvertimeModalOpen] = useState(false);
    const [isExpenseModalOpen, setExpenseModalOpen] = useState(false);

    const [overtimeDate, setOvertimeDate] = useState(new Date().toISOString().split('T')[0]);
    const [overtimeHours, setOvertimeHours] = useState(0);

    const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
    const [expenseCategory, setExpenseCategory] = useState('');
    const [expenseAmount, setExpenseAmount] = useState(0);
    const [expenseDescription, setExpenseDescription] = useState('');

    const { overtime: overtimeRate } = getHourlyRate();

    const handleAddOvertime = () => {
        if (overtimeHours <= 0) return;
        const newEntry: OvertimeEntry = {
            id: Date.now().toString(),
            date: new Date(overtimeDate).toISOString(),
            hours: overtimeHours,
            pay: overtimeHours * overtimeRate
        };
        setOvertimeEntries([...overtimeEntries, newEntry]);
        setOvertimeModalOpen(false);
        setOvertimeHours(0);
    };

    const handleAddExpense = () => {
        if (expenseAmount <= 0 || !expenseCategory) return;
        const newExpense: Expense = {
            id: Date.now().toString(),
            date: new Date(expenseDate).toISOString(),
            category: expenseCategory,
            amount: expenseAmount,
            description: expenseDescription
        };
        setExpenses([...expenses, newExpense]);
        setExpenseModalOpen(false);
        setExpenseAmount(0);
        setExpenseCategory('');
        setExpenseDescription('');
    };

    return (
        <>
            <div className="grid grid-cols-2 gap-4">
                <Button onClick={() => setOvertimeModalOpen(true)} className="py-6 text-lg"><PlusCircle className="w-6 h-6"/> ওভারটাইম যোগ</Button>
                <Button onClick={() => setExpenseModalOpen(true)} className="py-6 text-lg"><DollarSign className="w-6 h-6"/> খরচ যোগ</Button>
            </div>
            
            <Modal isOpen={isOvertimeModalOpen} onClose={() => setOvertimeModalOpen(false)} title="নতুন ওভারটাইম যোগ করুন">
                <div className="space-y-4">
                    <div>
                        <label>তারিখ</label>
                        <Input type="date" value={overtimeDate} onChange={e => setOvertimeDate(e.target.value)} />
                    </div>
                    <div>
                        <label>ওভারটাইম ঘন্টা</label>
                        <Input type="number" value={overtimeHours} onChange={e => setOvertimeHours(parseFloat(e.target.value) || 0)} />
                    </div>
                    <p className="text-center">আনুমানিক আয়: <span className="font-bold">৳{(overtimeHours * overtimeRate).toFixed(2)}</span></p>
                    <Button onClick={handleAddOvertime} className="w-full">যোগ করুন</Button>
                </div>
            </Modal>

            <Modal isOpen={isExpenseModalOpen} onClose={() => setExpenseModalOpen(false)} title="নতুন খরচ যোগ করুন">
                <div className="space-y-4">
                    <div>
                        <label>তারিখ</label>
                        <Input type="date" value={expenseDate} onChange={e => setExpenseDate(e.target.value)} />
                    </div>
                    <div>
                        <label>বিভাগ</label>
                        <Input type="text" value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)} placeholder="যেমন: যাতায়াত" />
                    </div>
                     <div>
                        <label>টাকার পরিমাণ</label>
                        <Input type="number" value={expenseAmount} onChange={e => setExpenseAmount(parseFloat(e.target.value) || 0)} />
                    </div>
                    <div>
                        <label>সংক্ষিপ্ত বর্ণনা</label>
                        <Input type="text" value={expenseDescription} onChange={e => setExpenseDescription(e.target.value)} />
                    </div>
                    <Button onClick={handleAddExpense} className="w-full">যোগ করুন</Button>
                </div>
            </Modal>
        </>
    );
};

const SettingsView = () => {
    const { settings, setSettings } = useAppContext();
    const [localSettings, setLocalSettings] = useState(settings);

    const handleSave = () => {
        setSettings(localSettings);
        alert('সেটিংস সেভ করা হয়েছে!');
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        setLocalSettings(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) || 0 : value
        }));
    };
    
    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold">সেটিংস</h2>
            <Card>
                <div className="space-y-4">
                    <div>
                        <label className="font-semibold">আপনার নাম</label>
                        <Input name="name" type="text" value={localSettings.name} onChange={handleChange} placeholder="আপনার নাম লিখুন"/>
                    </div>
                    <div>
                        <label className="font-semibold">মাসিক বেতন (৳)</label>
                        <Input name="monthlySalary" type="number" value={localSettings.monthlySalary} onChange={handleChange}/>
                    </div>
                    <div>
                        <label className="font-semibold">দৈনিক কাজের সময় (ঘন্টা)</label>
                        <Input name="dailyWorkHours" type="number" value={localSettings.dailyWorkHours} onChange={handleChange}/>
                    </div>
                     <div>
                        <label className="font-semibold">ওভারটাইম রেট (গুণিতক)</label>
                        <Input name="overtimeRateMultiplier" type="number" step="0.1" value={localSettings.overtimeRateMultiplier} onChange={handleChange}/>
                        <p className="text-sm text-gray-500 mt-1">সাধারণত 1.5 বা 2 হয়ে থাকে।</p>
                    </div>
                    <div>
                        <label className="font-semibold">অ্যাপ লক পিন (৪ সংখ্যা)</label>
                        <Input name="pin" type="password" value={localSettings.pin} onChange={handleChange} maxLength={4} placeholder="নতুন পিন দিন বা খালি রাখুন"/>
                         <p className="text-sm text-gray-500 mt-1">পিন সেট করলে অ্যাপ খোলার সময় প্রয়োজন হবে।</p>
                    </div>
                    <Button onClick={handleSave} className="w-full">সেভ করুন</Button>
                </div>
            </Card>
        </div>
    );
};


// --- APP PROVIDER & MAIN APP COMPONENT ---

const AppProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
    const [settings, setSettings] = useLocalStorage<UserSettings>('userSettings', defaultSettings);
    const [overtimeEntries, setOvertimeEntries] = useLocalStorage<OvertimeEntry[]>('overtimeEntries', []);
    const [expenses, setExpenses] = useLocalStorage<Expense[]>('expenses', []);
    const [selectedDate, setSelectedDate] = useState(new Date());

    const getHourlyRate = useCallback(() => {
        const { monthlySalary, dailyWorkHours, overtimeRateMultiplier } = settings;
        if (monthlySalary <= 0 || dailyWorkHours <= 0) {
            return { normal: 0, overtime: 0 };
        }
        const workingDays = 26; // Standard assumption
        const normal = monthlySalary / workingDays / dailyWorkHours;
        const overtime = normal * overtimeRateMultiplier;
        return { normal, overtime };
    }, [settings]);

    const { currentMonthEntries, currentMonthExpenses } = useMemo(() => {
        const year = selectedDate.getFullYear();
        const month = selectedDate.getMonth();

        const filterByMonth = <T extends {date: string}>(items: T[]) =>
            items.filter(item => {
                const itemDate = new Date(item.date);
                return itemDate.getFullYear() === year && itemDate.getMonth() === month;
            });

        return {
            currentMonthEntries: filterByMonth(overtimeEntries),
            currentMonthExpenses: filterByMonth(expenses),
        };
    }, [selectedDate, overtimeEntries, expenses]);


    const value = {
        settings, setSettings,
        overtimeEntries, setOvertimeEntries,
        expenses, setExpenses,
        currentMonthEntries,
        currentMonthExpenses,
        selectedDate, setSelectedDate,
        getHourlyRate,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}


function App() {
  const [currentView, setView] = useLocalStorage<View>('currentView', View.DASHBOARD);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const renderView = () => {
    switch(currentView) {
        case View.DASHBOARD: return <Dashboard />;
        case View.HISTORY: return <HistoryView />;
        case View.TRACKER: return <TrackerView />;
        case View.SETTINGS: return <SettingsView />;
        default: return <Dashboard />;
    }
  };
  
  return (
    <AppProvider>
        <AuthWrapper isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated}>
             <div className="min-h-screen text-gray-800 dark:text-gray-200">
                <Header title={currentView} />
                <main className="p-4 pb-24"> {/* Padding bottom for nav */}
                    {renderView()}
                </main>
                <BottomNav currentView={currentView} setView={setView} />
            </div>
        </AuthWrapper>
    </AppProvider>
  );
}

const AuthWrapper: React.FC<{children: React.ReactNode, isAuthenticated: boolean, setIsAuthenticated: (val: boolean) => void}> = ({ children, isAuthenticated, setIsAuthenticated }) => {
    const { settings } = useAppContext();
    const hasPin = settings.pin && settings.pin.length === 4;

    if (!isAuthenticated && hasPin) {
        return <PinLockScreen onUnlock={() => setIsAuthenticated(true)} hasPin={hasPin} />;
    }

    return <>{children}</>;
}


export default App;
