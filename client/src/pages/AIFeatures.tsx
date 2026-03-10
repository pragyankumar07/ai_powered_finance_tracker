import React, { useState, useRef, ChangeEvent, FormEvent } from 'react';
import {
  SparklesIcon,
  DocumentTextIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import {
  useCategorizeExpense,
  useScanReceipt,
  useCreateTransactionFromReceipt,
} from '../hooks/useApi';
import AIChatbot from '../components/ai/AIChatbot';

type CategorizeResult = {
  suggestedCategory: string;
  confidence?: number;
  reasoning?: string;
  alternatives?: string[];
};


const AIFeatures: React.FC = () => {
  // Categorization state
  const [description, setDescription] = useState('');
  const [categorizeResult, setCategorizeResult] = useState<CategorizeResult | null>(null);

  // Receipt scan state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [receiptResult, setReceiptResult] = useState<any | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Hooks
  const categorizeMutation = useCategorizeExpense();
  const scanReceiptMutation = useScanReceipt();
  const createFromReceiptMutation = useCreateTransactionFromReceipt();

  const handleCategorize = async (e: FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    const result = await categorizeMutation.mutateAsync({
      description: description.trim(),
    });

    if (result?.data) {
      setCategorizeResult(result.data as CategorizeResult);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setReceiptResult(null);
  };

  const handleScanReceipt = async () => {
    if (!selectedFile) return;

    const result = await scanReceiptMutation.mutateAsync(selectedFile);
    if (result?.data) {
      setReceiptResult(result.data);
      setIsCreateModalOpen(true);
    }
  };

  const handleCreateTransactionFromReceipt = async () => {
    if (!receiptResult) return;

    await createFromReceiptMutation.mutateAsync({
      receiptData: receiptResult,
    });
    setIsCreateModalOpen(false);
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto py-6 sm:py-8 px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 bg-primary-100 rounded-xl">
              <SparklesIcon className="h-6 w-6 text-primary-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
              AI Assistant
            </h1>
          </div>
          <p className="text-gray-500 max-w-2xl">
            Meet your personal financial co-pilot. Use natural language to understand your spending,
            automate categorization, and scan receipts instantly.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Chat Assistant Section - Focused & Prominent */}
          <div className="lg:col-span-12 xl:col-span-8">
            <AIChatbot />
          </div>

          {/* Side Tools Section */}
          <div className="lg:col-span-12 xl:col-span-4 space-y-6">
            {/* Smart Categorization */}
            <Card className="glass-card shadow-premium border-white/20">
              <Card.Header className="flex items-center gap-2 p-4 pb-2">
                <div className="p-1.5 bg-indigo-50 rounded-lg">
                  <SparklesIcon className="h-4 w-4 text-indigo-600" />
                </div>
                <Card.Title className="text-base">Smart Categorizer</Card.Title>
              </Card.Header>
              <Card.Content className="p-4 pt-0">
                <form onSubmit={handleCategorize} className="space-y-3">
                  <Input
                    placeholder="Transaction description..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    className="h-9 text-sm"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    fullWidth
                    isLoading={categorizeMutation.isPending}
                    leftIcon={<SparklesIcon className="h-3 w-3" />}
                  >
                    Categorize
                  </Button>
                </form>

                {categorizeResult && (
                  <div className="mt-4 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100/50 animate-in fade-in slide-in-from-top-2 duration-300">
                    <p className="text-xs font-bold text-indigo-700 uppercase tracking-widest mb-1">Result</p>
                    <p className="text-sm font-semibold text-indigo-900">{categorizeResult.suggestedCategory}</p>
                    {categorizeResult.reasoning && (
                      <p className="mt-1 text-[10px] text-gray-500 italic leading-tight">
                        "{categorizeResult.reasoning}"
                      </p>
                    )}
                  </div>
                )}
              </Card.Content>
            </Card>

            {/* Receipt Scanner */}
            <Card className="glass-card shadow-premium border-white/20">
              <Card.Header className="flex items-center gap-2 p-4 pb-2">
                <div className="p-1.5 bg-sky-50 rounded-lg">
                  <DocumentTextIcon className="h-4 w-4 text-sky-600" />
                </div>
                <Card.Title className="text-base">Receipt Scanner</Card.Title>
              </Card.Header>
              <Card.Content className="p-4 pt-0 space-y-3">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer group flex flex-col items-center justify-center py-6 px-4 border-2 border-dashed border-gray-200 rounded-xl hover:border-sky-500 hover:bg-sky-50/50 transition-all duration-300"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <DocumentTextIcon className="h-8 w-8 text-gray-300 group-hover:text-sky-500 transition-colors" />
                  <p className="mt-2 text-[11px] font-medium text-gray-500 text-center">
                    {selectedFile ? selectedFile.name : 'Click to upload receipt'}
                  </p>
                </div>

                {selectedFile && (
                  <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={handleScanReceipt}
                    isLoading={scanReceiptMutation.isPending}
                    leftIcon={<ArrowPathIcon className="h-3 w-3" />}
                  >
                    Scan Now
                  </Button>
                )}
              </Card.Content>
            </Card>
          </div>
        </div>

        {/* Modal: Receipt Creation */}
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title="Extracted Data"
          size="sm"
        >
          {receiptResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-tight">Merchant</p>
                  <p className="text-sm font-semibold text-gray-900">{receiptResult.merchant || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-tight">Amount</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {typeof receiptResult.amount === 'number' ? `$${receiptResult.amount.toFixed(2)}` : '—'}
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                fullWidth
                isLoading={createFromReceiptMutation.isPending}
                onClick={handleCreateTransactionFromReceipt}
              >
                Create Transaction
              </Button>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default AIFeatures;