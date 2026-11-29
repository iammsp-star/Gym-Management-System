'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { formatDate, formatINR, getMembershipStatus, cn } from '@/utils/helpers';
import { CreditCard, Calendar, Filter, Search, Download, TrendingUp, DollarSign, IndianRupee, ArrowUpRight, ArrowDownRight, Clock, Users } from 'lucide-react';

interface Transaction {
  id: string;
  member_id: string;
  plan_id: string;
  start_date: string;
  end_date: string;
  status: string;
  amount_paid: number;
  pending_amount: number;
  payment_mode: 'UPI' | 'Cash';
  created_at: string;
  member: { full_name: string; phone: string };
  plan: { name: string };
}

export default function MalikFeesPage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'cash' | 'upi' | 'pending'>('all');
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('today');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    const { data } = await supabase
      .from('memberships')
      .select(`
        *,
        member:users!member_id(full_name, phone),
        plan:plans(name)
      `)
      .order('created_at', { ascending: false })
      .limit(500);
    
    if (data) {
      setTransactions(data as unknown as Transaction[]);
      applyFilters(data as unknown as Transaction[]);
    }
    setLoading(false);
  };

  const applyFilters = (list: Transaction[]) => {
    let filtered = list;
    
    const now = new Date();
    let startDate: Date;
    
    switch (dateRange) {
      case 'today':
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      default:
        startDate = new Date(0);
    }
    
    if (dateRange !== 'all') {
      filtered = filtered.filter(t => new Date(t.created_at) >= startDate);
    }
    
    if (filter === 'cash') {
      filtered = filtered.filter(t => t.payment_mode === 'Cash');
    } else if (filter === 'upi') {
      filtered = filtered.filter(t => t.payment_mode === 'UPI');
    } else if (filter === 'pending') {
      filtered = filtered.filter(t => t.pending_amount > 0);
    }
    
    if (searchQuery) {
      filtered = filtered.filter(t => 
        t.member.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.member.phone.includes(searchQuery)
      );
    }
    
    setFilteredTransactions(filtered);
  };

  useEffect(() => {
    applyFilters(transactions);
  }, [filter, dateRange, searchQuery, transactions]);

  const stats = {
    total: transactions.reduce((sum, t) => sum + t.amount_paid, 0),
    cash: transactions.filter(t => t.payment_mode === 'Cash').reduce((sum, t) => sum + t.amount_paid, 0),
    upi: transactions.filter(t => t.payment_mode === 'UPI').reduce((sum, t) => sum + t.amount_paid, 0),
    pending: transactions.reduce((sum, t) => sum + t.pending_amount, 0),
    count: transactions.length,
  };

  const downloadCSV = () => {
    const csv = [
      ['Aapka Gym - Fee Collection Report', formatDate(new Date())],
      [''],
      ['Member', 'Phone', 'Plan', 'Amount Paid', 'Pending', 'Mode', 'Date', 'Validity'],
      ...filteredTransactions.map(t => [
        t.member.full_name,
        t.member.phone,
        t.plan.name,
        formatINR(t.amount_paid),
        formatINR(t.pending_amount),
        t.payment_mode,
        formatDate(t.created_at),
        `${formatDate(t.start_date)} - ${formatDate(t.end_date)}`,
      ]),
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aapka-gym-fees-${formatDate(new Date()).replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <RoleLayout role="malik" title={t('nav.fees')} subtitle={`${filteredTransactions.length} transactions • ${formatINR(stats.total)} total`}>
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-4">
        <Card className="p-4 text-center bg-gradient-to-r from-emerald-500 to-emerald-600">
          <p className="text-white/80 text-sm">{t('report.total_fees')}</p>
          <p className="text-2xl font-bold text-white">{formatINR(stats.total)}</p>
        </Card>
        <Card className="p-4 text-center bg-gradient-to-r from-green-500 to-emerald-500">
          <p className="text-white/80 text-sm">{t('report.cash')}</p>
          <p className="text-2xl font-bold text-white">{formatINR(stats.cash)}</p>
        </Card>
        <Card className="p-4 text-center bg-gradient-to-r from-blue-500 to-indigo-500">
          <p className="text-white/80 text-sm">{t('report.upi')}</p>
          <p className="text-2xl font-bold text-white">{formatINR(stats.upi)}</p>
        </Card>
        <Card className="p-4 text-center bg-gradient-to-r from-amber-500 to-orange-500">
          <p className="text-white/80 text-sm">{t('report.pending')}</p>
          <p className="text-2xl font-bold text-white">{formatINR(stats.pending)}</p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-4">
        <div className="flex gap-3 mb-3 flex-wrap">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder={t('common.search_transactions') || 'Search...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="px-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="today">{t('common.today')}</option>
            <option value="week">{t('common.this_week')}</option>
            <option value="month">{t('common.this_month')}</option>
            <option value="all">{t('common.all_time')}</option>
          </select>
          
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">{t('common.all')}</option>
            <option value="cash">{t('report.cash')}</option>
            <option value="upi">{t('report.upi')}</option>
            <option value="pending">{t('report.pending')}</option>
          </select>
          
          <Button variant="outline" onClick={downloadCSV} className="ml-auto">
            <Download className="w-4 h-4 mr-2" />
            {t('common.export_csv')}
          </Button>
        </div>
      </Card>

      {/* Transactions List */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <CreditCard className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">{t('common.no_transactions')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredTransactions.map((txn) => (
              <div key={txn.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-gray-50">
                <Avatar name={txn.member.full_name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-gray-900 truncate">{txn.member.full_name}</p>
                    <Badge variant="outline" size="sm">{txn.plan.name}</Badge>
                    <Badge variant={txn.payment_mode === 'Cash' ? 'success' : 'info'} size="sm">
                      {txn.payment_mode}
                    </Badge>
                    {txn.pending_amount > 0 && (
                      <Badge variant="warning" size="sm">
                        {t('common.pending')}: {formatINR(txn.pending_amount)}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 truncate">+91 {txn.member.phone.slice(-10)}</p>
                  <p className="text-xs text-gray-400">{t('common.date')}: {formatDate(txn.created_at)} • {t('common.validity')}: {formatDate(txn.start_date)} - {formatDate(txn.end_date)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-600">{formatINR(txn.amount_paid)}</p>
                  <p className="text-xs text-gray-400">{formatDate(txn.created_at, { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </RoleLayout>
  );
}