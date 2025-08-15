import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
// A importação estática do XLSX foi removida daqui. Será carregado dinamicamente.
import { LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChevronDown, ChevronUp, Settings, PauseCircle, Trash2, PlayCircle, Filter, Search, UploadCloud, FileText, AlertTriangle, CheckCircle, X, Globe, DollarSign, Tag, Network, Hash, Loader2, Save, Star, PlusCircle, BarChart2, DollarSign as DollarSignIcon, Target, Percent, Eye, Columns, ArrowUpDown, Edit } from 'lucide-react';

// Função para parsear o nome da campanha
const parseCampaignName = (name) => {
    const result = {
        product_name: 'N/A',
        affiliate_network: 'N/A',
        country: 'N/A',
        budget_value: 'N/A',
        campaign_date: 'N/A',
        identifier: 'N/A',
    };

    if (!name || typeof name !== 'string') return result;

    const productMatch = name.match(/^([^\[]+)/);
    if (productMatch) result.product_name = productMatch[1].trim();

    const networkMatch = name.match(/\[([^\]]+)\]/);
    if (networkMatch) result.affiliate_network = networkMatch[1];

    const countryMatch = name.match(/\]([^\[\$]+)\[/);
    if (countryMatch) result.country = countryMatch[1].trim();

    const budgetMatch = name.match(/\[\$([^\]]+)\]/);
    if (budgetMatch) result.budget_value = `$${budgetMatch[1]}`;
    
    const dateMatch = name.match(/(\d{2}[-/]\d{2}[-/]\d{2,4})/);
    if (dateMatch) result.campaign_date = dateMatch[1];

    const idMatch = name.match(/#(\d+)/);
    if (idMatch) result.identifier = `#${idMatch[1]}`;

    return result;
};


// Mock Data Inicial com novo formato de nome e métricas
const initialCampaignsData = [
    {
        id: 1,
        name: 'Eronex[DrCash]Mexico[$20]18/07/25 #4',
        status: 'active',
        pause_reason: null,
        data: [
            { date: '2024-07-20', 'Status da campanha': 'Qualificada', 'Impr.': 10500, 'Cliques': 1500, 'CTR': 0.1428, 'CPC méd.': 0.17, 'Custo': 250.00, 'Checkout': 120, 'Conversões': 50, 'Valor conv.': 1250.50, '% de impr. (parte sup.)': 0.85 },
            { date: '2024-07-22', 'Status da campanha': 'Qualificada', 'Impr.': 11000, 'Cliques': 1600, 'CTR': 0.1454, 'CPC méd.': 0.17, 'Custo': 275.00, 'Checkout': 130, 'Conversões': 55, 'Valor conv.': 1375.00, '% de impr. (parte sup.)': 0.88 },
        ]
    },
    {
        id: 2,
        name: 'DiaflexForte[DrCash]Romenia[$33]26/07/25 #2',
        status: 'active',
        pause_reason: null,
        data: [
            { date: '2024-07-20', 'Status da campanha': 'Qualificada', 'Impr.': 8000, 'Cliques': 800, 'CTR': 0.10, 'CPC méd.': 0.22, 'Custo': 180.00, 'Checkout': 90, 'Conversões': 40, 'Valor conv.': 950.00, '% de impr. (parte sup.)': 0.75 },
            { date: '2024-07-21', 'Status da campanha': 'Qualificada', 'Impr.': 8200, 'Cliques': 850, 'CTR': 0.1036, 'CPC méd.': 0.22, 'Custo': 190.00, 'Checkout': 95, 'Conversões': 42, 'Valor conv.': 1050.00, '% de impr. (parte sup.)': 0.77 },
        ]
    },
];

// Processa os dados iniciais com o parser
const initialCampaigns = initialCampaignsData.map(c => ({
    ...c,
    ...parseCampaignName(c.name)
}));


const initialPausedCampaignsData = [
    {
        id: 3,
        name: 'Oculax[DrCash]Mexico[$20]18-07-2025 #2',
        status: 'paused',
        pause_reason: 'Baixo ROI, aguardando nova criativa.',
        pause_date: '2024-06-15',
        data: []
    }
];

const initialPausedCampaigns = initialPausedCampaignsData.map(c => ({
    ...c,
    ...parseCampaignName(c.name)
}));


// Funções de formatação
const formatNumber = (num) => isNaN(num) ? 'N/A' : new Intl.NumberFormat('pt-BR').format(num);
const formatCurrency = (num) => isNaN(num) ? 'N/A' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
const formatPercent = (num) => isNaN(num) ? 'N/A' : `${num.toFixed(2).replace('.', ',')}%`;
const formatDecimal = (num) => isNaN(num) ? 'N/A' : num.toFixed(2).replace('.', ',');


// Componente Modal Genérico
const Modal = ({ isOpen, onClose, title, children, size = 'lg' }) => {
    if (!isOpen) return null;
    const sizeClasses = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl'
    };
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full ${sizeClasses[size]} m-4`}>
                <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">{title}</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">
                        <X size={24} />
                    </button>
                </div>
                <div className="p-6 max-h-[70vh] overflow-y-auto">{children}</div>
            </div>
        </div>
    );
};

// Componente de Upload de Arquivo
const FileUploader = ({ onUploadSuccess, XLSX, allCampaigns }) => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [importDate, setImportDate] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [conflictingData, setConflictingData] = useState(null);
    const [progress, setProgress] = useState(0);
    const [log, setLog] = useState([]);

    const addLog = (message, type = 'info') => {
        setLog(prev => [{ message, type, time: new Date() }, ...prev]);
    };

    const resetState = () => {
        setSelectedFile(null);
        setImportDate('');
    };

    const processFile = useCallback((file, dateForImport) => {
        if (!XLSX) {
            addLog("A biblioteca de processamento de arquivos ainda não foi carregada. Tente novamente em alguns segundos.", 'error');
            return;
        }
        const reader = new FileReader();
        reader.onprogress = (event) => {
            if (event.lengthComputable) {
                const percentLoaded = Math.round((event.loaded / event.total) * 100);
                setProgress(percentLoaded);
            }
        };
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array', cellDates: true });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet, { range: 2 });

                addLog(`Arquivo "${file.name}" lido com sucesso.`, 'success');
                
                if (!jsonData[0] || !('Campanha' in jsonData[0])) {
                    throw new Error('Estrutura do arquivo inválida. Coluna "Campanha" não encontrada após ajuste.');
                }
                
                const validData = jsonData.filter(row => row.Campanha && String(row.Campanha).trim() !== '' && String(row.Campanha).trim() !== '--' && String(row.Campanha).trim() !== 'Total');
                addLog(`${validData.length} de ${jsonData.length} linhas são válidas e serão processadas.`, 'info');

                const campaignsFromFile = validData.reduce((acc, row) => {
                    const campaignName = row.Campanha;
                    if (!acc[campaignName]) {
                        acc[campaignName] = [];
                    }
                    const dataPoint = { ...row, date: row.Dia || dateForImport };
                    delete dataPoint.Campanha;
                    delete dataPoint.Dia;
                    acc[campaignName].push(dataPoint);
                    return acc;
                }, {});
                
                addLog(`${Object.keys(campaignsFromFile).length} campanhas detectadas.`, 'info');

                const conflicts = [];
                Object.keys(campaignsFromFile).forEach(campaignName => {
                    const existingCampaign = allCampaigns.find(c => c.name === campaignName);
                    if (existingCampaign) {
                        const hasConflict = existingCampaign.data.some(d => d.date === dateForImport);
                        if (hasConflict) {
                            conflicts.push(campaignName);
                        }
                    }
                });

                if (conflicts.length > 0) {
                    addLog(`Conflito detectado para a data ${new Date(dateForImport).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}.`, 'warning');
                    setConflictingData({ 
                        campaigns: campaignsFromFile, 
                        conflicts,
                        date: dateForImport 
                    });
                    setIsModalOpen(true);
                } else {
                    onUploadSuccess(campaignsFromFile, false);
                    addLog(`Dados importados com sucesso para a data ${new Date(dateForImport).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}.`, 'success');
                    resetState();
                }

            } catch (error) {
                console.error("Erro ao processar arquivo:", error);
                addLog(`Erro: ${error.message}`, 'error');
            } finally {
                setTimeout(() => setProgress(0), 1000);
            }
        };
        reader.readAsArrayBuffer(file);
    }, [onUploadSuccess, XLSX, allCampaigns]);

    const onDrop = useCallback((acceptedFiles) => {
        const file = acceptedFiles.find(f => f.name.endsWith('.xlsx'));
        if (file) {
            setSelectedFile(file);
            addLog(`Arquivo "${file.name}" selecionado.`, 'info');
        } else {
            addLog('Arquivo inválido. Por favor, envie um arquivo .xlsx.', 'error');
            setSelectedFile(null);
        }
    }, []);
    
    const handleImportClick = () => {
        if (!selectedFile) {
            addLog('Nenhum arquivo selecionado para importar.', 'error');
            return;
        }
        if (!importDate) {
            addLog('Por favor, selecione uma data para a importação.', 'error');
            return;
        }
        addLog(`Iniciando importação do arquivo: ${selectedFile.name} para a data ${new Date(importDate).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}`, 'info');
        processFile(selectedFile, importDate);
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, noClick: !!selectedFile, accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] }, disabled: !XLSX });

    const handleReplace = () => {
        addLog('Usuário confirmou a substituição dos dados existentes.', 'info');
        onUploadSuccess(conflictingData.campaigns, true);
        setIsModalOpen(false);
        setConflictingData(null);
        resetState();
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-100">Painel de Controle</h2>
            <div className="grid md:grid-cols-3 gap-6 items-start">
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                        <div {...getRootProps()} className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors h-full flex flex-col justify-center ${!XLSX ? 'cursor-not-allowed bg-gray-100 dark:bg-gray-700' : isDragActive ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 cursor-pointer'}`}>
                            <input {...getInputProps()} />
                            {!XLSX ? (
                                <div className="flex flex-col items-center justify-center text-gray-500">
                                    <Loader2 className="animate-spin mb-2" size={32} />
                                    <p>Carregando...</p>
                                </div>
                            ) : selectedFile ? (
                                <div className="text-left">
                                    <p className="font-semibold text-gray-700 dark:text-gray-200">Arquivo Selecionado:</p>
                                    <p className="text-sm text-green-600 dark:text-green-400 break-words">{selectedFile.name}</p>
                                    <button onClick={() => setSelectedFile(null)} className="mt-2 text-xs text-red-500 hover:underline">Remover</button>
                                </div>
                            ) : (
                                <>
                                    <UploadCloud className="mx-auto text-gray-400 mb-2" size={32} />
                                    <p className="text-gray-600 dark:text-gray-300">Arraste e solte ou clique para selecionar</p>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <div>
                            <label htmlFor="import-date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Data da Importação
                            </label>
                            <input
                                type="date"
                                id="import-date"
                                value={importDate}
                                onChange={(e) => setImportDate(e.target.value)}
                                className="w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <button
                            onClick={handleImportClick}
                            disabled={!selectedFile || !XLSX}
                            className="w-full px-4 py-2 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                        >
                            Importar
                        </button>
                    </div>
                </div>
                
                <div className="md:col-span-1 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-lg max-h-48 overflow-y-auto">
                    <h3 className="font-semibold text-gray-700 dark:text-gray-200 mb-2">Log de Atividades</h3>
                    <ul className="space-y-2 text-sm">
                        {log.length === 0 && <li className="text-gray-500">Nenhuma atividade recente.</li>}
                        {log.map((item, index) => (
                            <li key={index} className="flex items-start">
                                {item.type === 'success' && <CheckCircle className="text-green-500 mr-2 mt-0.5 flex-shrink-0" size={16} />}
                                {item.type === 'error' && <AlertTriangle className="text-red-500 mr-2 mt-0.5 flex-shrink-0" size={16} />}
                                {item.type === 'info' && <FileText className="text-blue-500 mr-2 mt-0.5 flex-shrink-0" size={16} />}
                                {item.type === 'warning' && <AlertTriangle className="text-yellow-500 mr-2 mt-0.5 flex-shrink-0" size={16} />}
                                <span className="text-gray-600 dark:text-gray-400">{item.message}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            {progress > 0 && (
                <div className="mt-4 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                    <div className="bg-blue-600 h-1 rounded-full" style={{ width: `${progress}%` }}></div>
                </div>
            )}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Confirmar Substituição de Dados">
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Já existem dados para a data <strong className="text-yellow-500">{conflictingData?.date ? new Date(conflictingData.date).toLocaleDateString('pt-BR', {timeZone: 'UTC'}) : ''}</strong> nas seguintes campanhas:
                </p>
                <ul className="list-disc list-inside bg-gray-100 dark:bg-gray-700 p-3 rounded-md mb-6 max-h-32 overflow-y-auto">
                    {conflictingData?.conflicts.map(c => <li key={c}>{c}</li>)}
                </ul>
                <p className="text-gray-600 dark:text-gray-300 mb-6">Deseja apagar os dados antigos desta data e substituí-los com a nova importação?</p>
                <div className="flex justify-end gap-4">
                    <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-100 dark:hover:bg-gray-500">Cancelar</button>
                    <button onClick={handleReplace} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Substituir</button>
                </div>
            </Modal>
        </div>
    );
};


// Componente de Card da Campanha Ativa
const CampaignCard = ({ campaign, onPause, onDelete, onSelect, metricsConfig }) => {
    const status = campaign.data[0]?.['Status da campanha'] || 'N/A';
    const statusColor = status.includes('Qualificada') ? 'bg-green-500' : status.includes('Limitada') ? 'bg-yellow-500' : 'bg-gray-500';

    const calculatedMetrics = useMemo(() => {
        if (!campaign.data || campaign.data.length === 0) return {};
        const sum = (key) => campaign.data.reduce((acc, row) => acc + (Number(row[key]) || 0), 0);
        const avg = (key) => sum(key) / campaign.data.length;
        
        return {
            "Custo": formatCurrency(sum('Custo')),
            "Valor conv.": formatCurrency(sum('Valor conv.')),
            "Conversões": formatNumber(sum('Conversões')),
            "ROI": formatPercent(((sum('Valor conv.') - sum('Custo')) / (sum('Custo') || 1)) * 100),
            "CTR": formatPercent(avg('CTR') * 100),
            "Cliques": formatNumber(sum('Cliques')),
        };
    }, [campaign.data]);

    return (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col">
            <div className="p-4 border-b dark:border-gray-700">
                <div className="flex justify-between items-start">
                    <h3 className="font-bold text-base text-blue-600 dark:text-blue-400 cursor-pointer flex-1" onClick={() => onSelect(campaign.id)}>{campaign.product_name}</h3>
                    <span className={`text-xs text-white px-2 py-1 rounded-full ${statusColor}`}>{status}</span>
                </div>
                 <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 flex flex-wrap gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1"><Network size={12} /> {campaign.affiliate_network}</span>
                    <span className="flex items-center gap-1"><Globe size={12} /> {campaign.country}</span>
                    <span className="flex items-center gap-1"><DollarSign size={12} /> {campaign.budget_value}</span>
                    <span className="flex items-center gap-1"><Hash size={12} /> {campaign.identifier}</span>
                </div>
            </div>
            <div className="p-4 grid grid-cols-2 gap-4 flex-grow">
                {metricsConfig.map(metricName => (
                    <div key={metricName}>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{metricName}</p>
                        <p className="text-xl font-semibold text-gray-800 dark:text-gray-100">{calculatedMetrics[metricName] || 'N/A'}</p>
                    </div>
                ))}
            </div>
            <div className="p-2 bg-gray-50 dark:bg-gray-700/50 flex justify-end items-center gap-2">
                <button onClick={() => onPause(campaign.id)} className="p-2 text-gray-500 hover:text-yellow-600 dark:hover:text-yellow-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors" title="Pausar Campanha">
                    <PauseCircle size={20} />
                </button>
                <button onClick={() => onDelete(campaign.id)} className="p-2 text-gray-500 hover:text-red-600 dark:hover:text-red-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors" title="Excluir Campanha">
                    <Trash2 size={20} />
                </button>
            </div>
        </div>
    );
};

// Componente do Dashboard
const Dashboard = ({ campaigns, pausedCampaigns, setCampaigns, setPausedCampaigns, onSelectCampaign, XLSX }) => {
    const [filter, setFilter] = useState('');
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null });
    const [pauseModal, setPauseModal] = useState({ isOpen: false, id: null, reason: '' });
    const [metricsConfigModal, setMetricsConfigModal] = useState(false);
    
    const allMetricNames = ["Custo", "Valor conv.", "Conversões", "ROI", "CTR", "Cliques"];
    const [quickViewMetrics, setQuickViewMetrics] = useState(["Custo", "Valor conv.", "Conversões", "ROI"]);

    const handleUploadSuccess = (newCampaignsData, shouldReplace) => {
        setCampaigns(prevCampaigns => {
            const campaignsToUpdate = JSON.parse(JSON.stringify(prevCampaigns));

            Object.entries(newCampaignsData).forEach(([campaignName, newDataPoints]) => {
                const parsedInfo = parseCampaignName(campaignName);
                let existingCampaign = campaignsToUpdate.find(c => c.name === campaignName);

                if (!existingCampaign) {
                    existingCampaign = {
                        id: Math.max(0, ...campaignsToUpdate.map(c => c.id), ...pausedCampaigns.map(c => c.id)) + 1,
                        name: campaignName,
                        status: 'active',
                        pause_reason: null,
                        data: [],
                        ...parsedInfo
                    };
                    campaignsToUpdate.push(existingCampaign);
                }

                newDataPoints.forEach(newPoint => {
                    if (shouldReplace) {
                        existingCampaign.data = existingCampaign.data.filter(d => d.date !== newPoint.date);
                    }
                    existingCampaign.data.push(newPoint);
                });

                existingCampaign.data.sort((a, b) => new Date(a.date) - new Date(b.date));
            });

            return campaignsToUpdate;
        });
    };

    const handleDelete = (id) => setDeleteModal({ isOpen: true, id });
    const confirmDelete = () => {
        setCampaigns(campaigns.filter(c => c.id !== deleteModal.id));
        setDeleteModal({ isOpen: false, id: null });
    };

    const handlePause = (id) => setPauseModal({ isOpen: true, id, reason: '' });
    const confirmPause = () => {
        const campaignToPause = campaigns.find(c => c.id === pauseModal.id);
        if (campaignToPause) {
            setPausedCampaigns([...pausedCampaigns, { ...campaignToPause, status: 'paused', pause_reason: pauseModal.reason, pause_date: new Date().toISOString().split('T')[0] }]);
            setCampaigns(campaigns.filter(c => c.id !== pauseModal.id));
        }
        setPauseModal({ isOpen: false, id: null, reason: '' });
    };

    const handleReactivate = (id) => {
        const campaignToReactivate = pausedCampaigns.find(c => c.id === id);
        if (campaignToReactivate) {
            setCampaigns([...campaigns, { ...campaignToReactivate, status: 'active', pause_reason: null, pause_date: null }]);
            setPausedCampaigns(pausedCampaigns.filter(c => c.id !== id));
        }
    };
    
    const handleUpdatePauseReason = (id, reason) => {
        setPausedCampaigns(pausedCampaigns.map(c => c.id === id ? { ...c, pause_reason: reason } : c));
    };

    const handleMetricsSelection = (metricName) => {
        setQuickViewMetrics(prev => {
            if (prev.includes(metricName)) {
                return prev.filter(m => m !== metricName);
            }
            if (prev.length < 4) {
                return [...prev, metricName];
            }
            return prev;
        });
    };

    const filteredCampaigns = campaigns.filter(c => 
        c.name.toLowerCase().includes(filter.toLowerCase()) ||
        c.product_name.toLowerCase().includes(filter.toLowerCase())
    );

    return (
        <div className="space-y-8">
            <FileUploader onUploadSuccess={handleUploadSuccess} XLSX={XLSX} allCampaigns={campaigns} />

            {/* Campanhas Ativas */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <div className="flex flex-wrap justify-between items-center mb-4 gap-4">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Campanhas Ativas ({filteredCampaigns.length})</h2>
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                type="text"
                                placeholder="Buscar por nome ou produto..."
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                className="pl-10 pr-4 py-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <button onClick={() => setMetricsConfigModal(true)} className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors" title="Configurar Métricas Rápidas">
                            <Settings size={20} />
                        </button>
                    </div>
                </div>
                {filteredCampaigns.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredCampaigns.map(campaign => (
                            <CampaignCard
                                key={campaign.id}
                                campaign={campaign}
                                onPause={handlePause}
                                onDelete={handleDelete}
                                onSelect={onSelectCampaign}
                                metricsConfig={quickViewMetrics}
                            />
                        ))}
                    </div>
                ) : (
                    <p className="text-center text-gray-500 dark:text-gray-400 py-8">Nenhuma campanha ativa encontrada.</p>
                )}
            </div>

            {/* Campanhas Pausadas */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-100">Campanhas Pausadas ({pausedCampaigns.length})</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                            <tr>
                                <th scope="col" className="px-6 py-3">Nome da Campanha</th>
                                <th scope="col" className="px-6 py-3">Motivo da Pausa</th>
                                <th scope="col" className="px-6 py-3">Data da Pausa</th>
                                <th scope="col" className="px-6 py-3 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pausedCampaigns.map(campaign => (
                                <tr key={campaign.id} className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600">
                                    <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white">{campaign.name}</th>
                                    <td className="px-6 py-4">
                                        <input 
                                            type="text"
                                            value={campaign.pause_reason}
                                            onChange={(e) => handleUpdatePauseReason(campaign.id, e.target.value)}
                                            className="w-full bg-transparent border-b border-gray-300 dark:border-gray-600 focus:outline-none focus:border-blue-500"
                                            placeholder="Adicionar motivo..."
                                        />
                                    </td>
                                    <td className="px-6 py-4">{new Date(campaign.pause_date).toLocaleDateString('pt-BR')}</td>
                                    <td className="px-6 py-4 text-right">
                                        <button onClick={() => handleReactivate(campaign.id)} className="p-2 text-gray-500 hover:text-green-600 dark:hover:text-green-400 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors" title="Reativar Campanha">
                                            <PlayCircle size={20} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                             {pausedCampaigns.length === 0 && (
                                <tr>
                                    <td colSpan="4" className="text-center py-8 text-gray-500 dark:text-gray-400">Nenhuma campanha pausada.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modals */}
            <Modal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ isOpen: false, id: null })} title="Confirmar Exclusão">
                <p className="text-gray-600 dark:text-gray-300 mb-6">Você tem certeza que deseja excluir esta campanha? Esta ação não pode ser desfeita.</p>
                <div className="flex justify-end gap-4">
                    <button onClick={() => setDeleteModal({ isOpen: false, id: null })} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-100 dark:hover:bg-gray-500">Cancelar</button>
                    <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700">Excluir</button>
                </div>
            </Modal>
             <Modal isOpen={pauseModal.isOpen} onClose={() => setPauseModal({ isOpen: false, id: null, reason: '' })} title="Pausar Campanha">
                <div className="space-y-4">
                    <p className="text-gray-600 dark:text-gray-300">Por favor, insira o motivo para pausar esta campanha (opcional).</p>
                    <textarea value={pauseModal.reason} onChange={(e) => setPauseModal({...pauseModal, reason: e.target.value})} className="w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500" rows="3" placeholder="Ex: Baixo desempenho..."></textarea>
                </div>
                <div className="flex justify-end gap-4 mt-6">
                    <button onClick={() => setPauseModal({ isOpen: false, id: null, reason: '' })} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-100 dark:hover:bg-gray-500">Cancelar</button>
                    <button onClick={confirmPause} className="px-4 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600">Pausar</button>
                </div>
            </Modal>
            <Modal isOpen={metricsConfigModal} onClose={() => setMetricsConfigModal(false)} title="Configurar Métricas de Visualização Rápida">
                <p className="text-gray-600 dark:text-gray-300 mb-4">Selecione até 4 métricas para exibir nos cards.</p>
                <div className="grid grid-cols-2 gap-2">
                    {allMetricNames.map(metric => (
                        <label key={metric} className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer">
                            <input type="checkbox" checked={quickViewMetrics.includes(metric)} onChange={() => handleMetricsSelection(metric)} disabled={!quickViewMetrics.includes(metric) && quickViewMetrics.length >= 4} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                            <span className="text-gray-700 dark:text-gray-200">{metric}</span>
                        </label>
                    ))}
                </div>
                <div className="flex justify-end mt-6">
                     <button onClick={() => setMetricsConfigModal(false)} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Salvar</button>
                </div>
            </Modal>
        </div>
    );
};

// Componente de Detalhe da Campanha
const CampaignDetail = ({ campaign, onBack, chartTemplates, setChartTemplates, defaultTemplateName, setDefaultTemplateName, updateCampaignData, addColumnToAllCampaigns, tableLayouts, setTableLayouts, defaultTableLayoutName, setDefaultTableLayoutName }) => {
    
    // State local para os dados da tabela, permitindo edição
    const [localCampaignData, setLocalCampaignData] = useState(JSON.parse(JSON.stringify(campaign.data)));
    
    useEffect(() => {
        setLocalCampaignData(JSON.parse(JSON.stringify(campaign.data)));
    }, [campaign.data]);

    const metricasCalculadas = {
      "Performance Geral": { icon: BarChart2, metrics: {
        "CTR Médio": { formula: "AVG(CTR) * 100", formato: "percentual" },
        "CPC Médio": { formula: "AVG('CPC méd.')", formato: "moeda" },
        "Total Impressões": { formula: "SUM('Impr.')", formato: "numero" },
        "Total Cliques": { formula: "SUM(Cliques)", formato: "numero" }
      }},
      "Conversões e Vendas": { icon: Target, metrics: {
        "Total Checkout": { formula: "SUM(Checkout)", formato: "numero" },
        "Total Conversões": { formula: "SUM(Conversões)", formato: "numero" },
        "Taxa Checkout/Conversão": { formula: "SUM(Checkout) / SUM(Conversões)", formato: "decimal" },
        "Cliques por Venda": { formula: "SUM(Cliques) / SUM(Conversões)", formato: "decimal" }
      }},
      "Financeiro": { icon: DollarSignIcon, metrics: {
        "Custo Total": { formula: "SUM(Custo)", formato: "moeda" },
        "Valor Total Conversões": { formula: "SUM('Valor conv.')", formato: "moeda" },
        "Custo por Conversão Médio": { formula: "SUM(Custo) / SUM(Conversões)", formato: "moeda" },
        "Lucro Líquido": { formula: "SUM('Valor conv.') - SUM(Custo)", formato: "moeda" }
      }},
      "Métricas de Impressão": { icon: Percent, metrics: {
        "ROI Calculado": { formula: "((SUM('Valor conv.') - SUM(Custo)) / SUM(Custo)) * 100", formato: "percentual" },
        "% Impressões Parte Superior": { formula: "AVG('% de impr. (parte sup.)') * 100", formato: "percentual" },
      }}
    };

    const calculatedMetrics = useMemo(() => {
        if (!localCampaignData || localCampaignData.length === 0) return {};
        const sum = (key) => localCampaignData.reduce((acc, row) => acc + (Number(row[key]) || 0), 0);
        const avg = (key) => sum(key) / localCampaignData.filter(row => row[key] !== undefined).length;
        const evaluate = (formula) => {
            let processedFormula = formula
                .replace(/SUM\((['"]?)(.*?)\1\)/g, (match, quote, key) => sum(key))
                .replace(/AVG\((['"]?)(.*?)\1\)/g, (match, quote, key) => avg(key));
            try {
                const result = new Function(`return ${processedFormula}`)();
                return isNaN(result) || !isFinite(result) ? 0 : result;
            } catch (e) { console.error("Error evaluating formula:", formula, e); return 0; }
        };
        const results = {};
        for (const category in metricasCalculadas) {
            results[category] = { icon: metricasCalculadas[category].icon, metrics: {} };
            for (const name in metricasCalculadas[category].metrics) {
                const { formula, formato } = metricasCalculadas[category].metrics[name];
                const value = evaluate(formula);
                let formattedValue;
                switch (formato) {
                    case 'moeda': formattedValue = formatCurrency(value); break;
                    case 'percentual': formattedValue = formatPercent(value); break;
                    case 'decimal': formattedValue = formatDecimal(value); break;
                    case 'numero': default: formattedValue = formatNumber(Math.round(value));
                }
                results[category].metrics[name] = formattedValue;
            }
        }
        return results;
    }, [localCampaignData, metricasCalculadas]);

    const [isPerformanceVisible, setIsPerformanceVisible] = useState(true);
    const [isChartVisible, setIsChartVisible] = useState(true);
    const [isDataVisible, setIsDataVisible] = useState(true);
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
    const [isLayoutModalOpen, setIsLayoutModalOpen] = useState(false);
    const [isAddColumnModalOpen, setIsAddColumnModalOpen] = useState(false);
    const [editingCell, setEditingCell] = useState(null); // { rowIndex, colKey }

    const metricKeysForChart = useMemo(() => localCampaignData.length > 0 ? Object.keys(localCampaignData[0]).filter(k => typeof localCampaignData[0][k] === 'number') : [], [localCampaignData]);
    const defaultMetrics = chartTemplates.find(t => t.name === defaultTemplateName)?.metrics || ['Cliques', 'Conversões'];
    const [chartMetrics, setChartMetrics] = useState(defaultMetrics);
    const [chartType, setChartType] = useState('line');

    const chartData = useMemo(() => localCampaignData.map(d => ({...d, date: new Date(d.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })})), [localCampaignData]);
    const chartColors = ['#8884d8', '#82ca9d', '#ffc658', '#ff8042', '#0088FE', '#00C49F'];
    const percentageMetrics = useMemo(() => metricKeysForChart.filter(k => k.includes('%') || k.toUpperCase() === 'CTR'), [metricKeysForChart]);

    const tooltipFormatter = (value, name) => {
        if (percentageMetrics.includes(name)) {
            return `${(value * 100).toFixed(2)}%`;
        }
        if (name.toLowerCase().includes('custo') || name.toLowerCase().includes('valor')) {
            return formatCurrency(value);
        }
        return formatNumber(value);
    };
    
    const handleTemplateChange = (e) => {
        const templateName = e.target.value;
        const template = chartTemplates.find(t => t.name === templateName);
        if (template) {
            setChartMetrics(template.metrics);
        }
    };
    
    // Lógica da Tabela de Dados
    const allDates = useMemo(() => {
        if (localCampaignData.length < 1) return [];
        const sortedData = [...localCampaignData].sort((a,b) => new Date(a.date) - new Date(b.date));
        const startDate = new Date(sortedData[0].date);
        const endDate = new Date(sortedData[sortedData.length - 1].date);
        const dates = [];
        for (let dt = new Date(startDate); dt <= endDate; dt.setDate(dt.getDate() + 1)) {
            dates.push(new Date(dt).toISOString().split('T')[0]);
        }
        return dates;
    }, [localCampaignData]);

    const fullTableData = useMemo(() => {
        const dataMap = new Map(localCampaignData.map(d => [d.date, d]));
        return allDates.map(date => dataMap.get(date) || { date, isGap: true });
    }, [localCampaignData, allDates]);

    const allTableColumns = useMemo(() => {
        const columns = new Set();
        localCampaignData.forEach(row => {
            Object.keys(row).forEach(key => columns.add(key));
        });
        const sortedColumns = Array.from(columns).filter(c => c !== 'date' && c !== 'isGap' && c !== 'editStatus');
        return ['date', ...sortedColumns];
    }, [localCampaignData]);
    
    const [activeTableLayout, setActiveTableLayout] = useState(defaultTableLayoutName);
    const visibleColumns = useMemo(() => {
        const layout = tableLayouts.find(l => l.name === activeTableLayout);
        return layout ? layout.columns : allTableColumns;
    }, [activeTableLayout, tableLayouts, allTableColumns]);

    const handleCellChange = (e, rowIndex, colKey) => {
        const updatedData = [...localCampaignData];
        const originalRow = updatedData.find(d => d.date === fullTableData[rowIndex].date);
        const originalValue = originalRow ? originalRow[colKey] : undefined;

        const newRowData = {...fullTableData[rowIndex], [colKey]: e.target.value, isGap: false };
        
        if (!newRowData.editStatus) newRowData.editStatus = {};

        if (originalValue === undefined || originalValue === '') {
            newRowData.editStatus[colKey] = 'added';
        } else {
            newRowData.editStatus[colKey] = 'modified';
        }
        
        const existingRowIndex = updatedData.findIndex(d => d.date === newRowData.date);
        if (existingRowIndex > -1) {
            updatedData[existingRowIndex] = newRowData;
        } else {
            updatedData.push(newRowData);
        }
        
        setLocalCampaignData(updatedData);
    };

    const handleSaveEdits = () => {
        if (window.confirm("Tem certeza que deseja salvar as alterações?")) {
            updateCampaignData(campaign.id, localCampaignData);
            setEditingCell(null);
        }
    };

    const renderChart = () => {
        const yAxis1Metrics = chartMetrics.filter(m => !percentageMetrics.includes(m));
        const yAxis2Metrics = chartMetrics.filter(m => percentageMetrics.includes(m));

        const chartProps = {
            data: chartData,
            margin: { top: 5, right: 30, left: 20, bottom: 5 },
        };

        const components = (
            <>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" tickFormatter={(tick) => formatNumber(tick)} />
                {yAxis2Metrics.length > 0 && <YAxis yAxisId="right" orientation="right" tickFormatter={(tick) => `${(tick * 100).toFixed(0)}%`} />}
                <Tooltip formatter={tooltipFormatter} />
                <Legend />
            </>
        );
        
        const lines = (
            <>
                {yAxis1Metrics.map((m, i) => <Line key={m} yAxisId="left" type="monotone" dataKey={m} name={m} stroke={chartColors[i % chartColors.length]} />)}
                {yAxis2Metrics.map((m, i) => <Line key={m} yAxisId="right" type="monotone" dataKey={m} name={m} stroke={chartColors[(i + yAxis1Metrics.length) % chartColors.length]} />)}
            </>
        );

        const bars = (
             <>
                {yAxis1Metrics.map((m, i) => <Bar key={m} yAxisId="left" dataKey={m} name={m} fill={chartColors[i % chartColors.length]} />)}
                {yAxis2Metrics.map((m, i) => <Bar key={m} yAxisId="right" dataKey={m} name={m} fill={chartColors[(i + yAxis1Metrics.length) % chartColors.length]} />)}
            </>
        );

        switch (chartType) {
            case 'bar': return <BarChart {...chartProps}>{components}{bars}</BarChart>;
            case 'area': return <AreaChart {...chartProps}>{components}{/* Area does not support dual axis well, using Line instead */}{lines}</AreaChart>;
            case 'line':
            default: return <LineChart {...chartProps}>{components}{lines}</LineChart>;
        }
    };


    if (!campaign) return <div>Carregando...</div>;

    return (
        <div className="space-y-8">
            <button onClick={onBack} className="flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline mb-4">&larr; Voltar para o Dashboard</button>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{campaign.name}</h1>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <button onClick={() => setIsPerformanceVisible(!isPerformanceVisible)} className="w-full p-4 flex justify-between items-center text-left">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Performance Geral da Campanha</h2>
                    {isPerformanceVisible ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                </button>
                {isPerformanceVisible && (
                    <div className="p-6 border-t dark:border-gray-700 space-y-6">
                        {Object.entries(calculatedMetrics).map(([category, data]) => (
                            <div key={category}>
                                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-gray-700 dark:text-gray-200">
                                    <data.icon size={20} /> {category}
                                </h3>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    {Object.entries(data.metrics).map(([name, value]) => (
                                        <div key={name} className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg">
                                            <p className="text-sm text-gray-500 dark:text-gray-400">{name}</p>
                                            <p className="text-2xl font-semibold text-gray-800 dark:text-gray-100">{value}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

             <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <button onClick={() => setIsChartVisible(!isChartVisible)} className="w-full p-4 flex justify-between items-center text-left">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Gráfico de Desempenho</h2>
                    {isChartVisible ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                </button>
                {isChartVisible && (
                    <div className="p-6 border-t dark:border-gray-700">
                        <div className="flex flex-wrap gap-4 mb-4 items-center">
                            <div className="flex-1">
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Template de Gráfico</label>
                                <select onChange={handleTemplateChange} defaultValue={defaultTemplateName} className="w-full mt-1 p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                                    {chartTemplates.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
                                </select>
                            </div>
                             <div>
                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Tipo de Gráfico</label>
                                <select value={chartType} onChange={e => setChartType(e.target.value)} className="w-full mt-1 p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                                    <option value="line">Linha</option>
                                    <option value="bar">Barra</option>
                                </select>
                            </div>
                            <button onClick={() => setIsTemplateModalOpen(true)} className="self-end px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">
                                Gerenciar Templates
                            </button>
                        </div>
                        <ResponsiveContainer width="100%" height={400}>
                            {renderChart()}
                        </ResponsiveContainer>
                    </div>
                )}
            </div>
            
            <ChartTemplateModal isOpen={isTemplateModalOpen} onClose={() => setIsTemplateModalOpen(false)} allMetrics={metricKeysForChart} templates={chartTemplates} setTemplates={setChartTemplates} defaultTemplate={defaultTemplateName} setDefaultTemplate={setDefaultTemplateName}/>

            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <button onClick={() => setIsDataVisible(!isDataVisible)} className="w-full p-4 flex justify-between items-center text-left">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Dados da Campanha</h2>
                    {isDataVisible ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                </button>
                {isDataVisible && (
                    <>
                    <div className="p-4 border-t dark:border-gray-700 flex flex-wrap justify-between items-center gap-4">
                        <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-2"><div className="w-4 h-4 bg-yellow-200 dark:bg-yellow-800 rounded"></div> Célula Alterada Manualmente</span>
                            <span className="flex items-center gap-2"><div className="w-4 h-4 bg-blue-200 dark:bg-blue-800 rounded"></div> Dados Adicionados Manualmente</span>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setIsAddColumnModalOpen(true)} className="px-3 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 flex items-center gap-2"><PlusCircle size={16}/> Adicionar Coluna</button>
                            <button onClick={() => setIsLayoutModalOpen(true)} className="px-3 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-100 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 flex items-center gap-2"><Columns size={16}/> Layout</button>
                        </div>
                    </div>
                    <div className="border-t dark:border-gray-700 overflow-x-auto">
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                                <tr>
                                    {visibleColumns.map(col => (
                                        <th key={col} scope="col" className={`px-4 py-3 whitespace-nowrap ${col === 'date' ? 'sticky left-0 z-10 bg-gray-50 dark:bg-gray-700' : ''}`}>{col === 'date' ? 'Data' : col}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {fullTableData.map((row, rowIndex) => (
                                    <tr key={row.date} className={`border-b dark:border-gray-700 ${row.isGap ? 'bg-red-100 dark:bg-red-900/50' : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-600'}`}>
                                        {row.isGap ? (
                                            <>
                                                <td className="px-4 py-3 sticky left-0 z-10 font-medium text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-900/50">{new Date(row.date).toLocaleDateString('pt-BR', {timeZone: 'UTC'})}</td>
                                                <td colSpan={visibleColumns.length - 1} className="px-4 py-3 text-center text-red-700 dark:text-red-300 italic">
                                                    Nenhuma Informação da campanha nessa Data
                                                </td>
                                            </>
                                        ) : (
                                            visibleColumns.map(colKey => (
                                                <td key={colKey} onDoubleClick={() => colKey !== 'date' && setEditingCell({ rowIndex, colKey })} className={`px-4 py-3 whitespace-nowrap ${colKey === 'date' ? 'sticky left-0 z-10 font-medium text-gray-900 dark:text-white bg-inherit' : ''} 
                                                ${row.editStatus?.[colKey] === 'modified' ? 'bg-yellow-200 dark:bg-yellow-800/50' : ''}
                                                ${row.editStatus?.[colKey] === 'added' ? 'bg-blue-200 dark:bg-blue-800/50' : ''}
                                                `}>
                                                    {editingCell?.rowIndex === rowIndex && editingCell?.colKey === colKey ? (
                                                        <input 
                                                            type="text"
                                                            defaultValue={row[colKey]}
                                                            onBlur={(e) => { handleCellChange(e, rowIndex, colKey); setEditingCell(null); }}
                                                            onKeyDown={(e) => { if (e.key === 'Enter') { handleCellChange(e, rowIndex, colKey); setEditingCell(null); } }}
                                                            autoFocus
                                                            className="w-full p-0 m-0 bg-transparent border-b border-blue-500 outline-none"
                                                        />
                                                    ) : (
                                                        colKey === 'date' ? new Date(row[colKey]).toLocaleDateString('pt-BR', {timeZone: 'UTC'}) : String(row[colKey] ?? '')
                                                    )}
                                                </td>
                                            ))
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    </>
                )}
            </div>
            <AddColumnModal isOpen={isAddColumnModalOpen} onClose={() => setIsAddColumnModalOpen(false)} addColumnToAllCampaigns={addColumnToAllCampaigns} />
            <TableLayoutModal isOpen={isLayoutModalOpen} onClose={() => setIsLayoutModalOpen(false)} allColumns={allTableColumns} layouts={tableLayouts} setLayouts={setTableLayouts} defaultLayout={defaultTableLayoutName} setDefaultLayout={setDefaultTableLayoutName} onSaveEdits={handleSaveEdits} />
        </div>
    );
};

const ChartTemplateModal = ({ isOpen, onClose, allMetrics, templates, setTemplates, defaultTemplate, setDefaultTemplate }) => {
    const [templateName, setTemplateName] = useState('');
    const [selectedMetrics, setSelectedMetrics] = useState([]);
    const [isDefault, setIsDefault] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);

    useEffect(() => {
        if (editingTemplate) {
            setTemplateName(editingTemplate.name);
            setSelectedMetrics(editingTemplate.metrics);
            setIsDefault(editingTemplate.name === defaultTemplate);
        } else {
            setTemplateName('');
            setSelectedMetrics([]);
            setIsDefault(false);
        }
    }, [editingTemplate, defaultTemplate]);

    const handleSave = () => {
        if (!templateName || selectedMetrics.length === 0) {
            alert('Por favor, dê um nome ao template e selecione ao menos uma métrica.');
            return;
        }
        
        const newTemplate = { name: templateName, metrics: selectedMetrics };
        const existingIndex = templates.findIndex(t => t.name === (editingTemplate?.name || templateName));
        
        let updatedTemplates;
        if (existingIndex > -1) {
            updatedTemplates = [...templates];
            updatedTemplates[existingIndex] = newTemplate;
        } else {
            updatedTemplates = [...templates, newTemplate];
        }
        setTemplates(updatedTemplates);

        if (isDefault) {
            setDefaultTemplate(templateName);
        } else if (defaultTemplate === (editingTemplate?.name || templateName)) {
            setDefaultTemplate('');
        }
        
        setEditingTemplate(null);
    };
    
    const handleDelete = (nameToDelete) => {
        if (window.confirm(`Tem certeza que deseja deletar o template "${nameToDelete}"?`)) {
            setTemplates(templates.filter(t => t.name !== nameToDelete));
            if (defaultTemplate === nameToDelete) {
                setDefaultTemplate('');
            }
        }
    };

    const handleMetricToggle = (metric) => {
        setSelectedMetrics(prev => 
            prev.includes(metric) ? prev.filter(m => m !== metric) : [...prev, metric]
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={() => { setEditingTemplate(null); onClose(); }} title="Gerenciar Template de Gráfico">
            <div className="grid grid-cols-3 gap-6">
                <div className="col-span-1">
                    <h4 className="font-semibold mb-2">Templates Salvos</h4>
                    <div className="space-y-2">
                        {templates.map(t => (
                            <div key={t.name} className="flex justify-between items-center p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
                                <button onClick={() => setEditingTemplate(t)} className="text-left flex-1">{t.name} {t.name === defaultTemplate && <Star size={12} className="inline text-yellow-500" />}</button>
                                <button onClick={() => handleDelete(t.name)} className="text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="col-span-2 space-y-4">
                    <h4 className="font-semibold mb-2">{editingTemplate ? 'Editando Template' : 'Novo Template'}</h4>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome do Template</label>
                        <input type="text" value={templateName} onChange={e => setTemplateName(e.target.value)} className="mt-1 w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="Ex: Análise de ROI" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Métricas</label>
                        <div className="mt-1 grid grid-cols-2 gap-2 border rounded-md p-2 max-h-48 overflow-y-auto">
                            {allMetrics.map(metric => (
                                <label key={metric} className="flex items-center space-x-2 p-1 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-md cursor-pointer">
                                    <input type="checkbox" checked={selectedMetrics.includes(metric)} onChange={() => handleMetricToggle(metric)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                    <span>{metric}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <label className="flex items-center space-x-2">
                        <input type="checkbox" checked={isDefault} onChange={e => setIsDefault(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                        <span>Tornar este o template padrão</span>
                    </label>
                    <div className="flex justify-end gap-2">
                         <button onClick={() => setEditingTemplate(null)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-100 dark:hover:bg-gray-500">Novo</button>
                        <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"><Save size={16}/> Salvar</button>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

const AddColumnModal = ({ isOpen, onClose, addColumnToAllCampaigns }) => {
    const [columnName, setColumnName] = useState('');
    const handleSubmit = () => {
        if (columnName.trim()) {
            addColumnToAllCampaigns(columnName.trim());
            setColumnName('');
            onClose();
        } else {
            alert("O nome da coluna não pode ser vazio.");
        }
    };
    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Adicionar Nova Coluna de Métrica" size="sm">
            <div className="space-y-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nome da Nova Coluna</label>
                <input type="text" value={columnName} onChange={e => setColumnName(e.target.value)} className="mt-1 w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="Ex: Custo Adicional" />
            </div>
            <div className="mt-6 flex justify-end gap-4">
                <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-100 dark:hover:bg-gray-500">Cancelar</button>
                <button onClick={handleSubmit} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Adicionar</button>
            </div>
        </Modal>
    );
};

const TableLayoutModal = ({ isOpen, onClose, allColumns, layouts, setLayouts, defaultLayout, setDefaultLayout, onSaveEdits }) => {
    const [layoutName, setLayoutName] = useState('');
    const [orderedColumns, setOrderedColumns] = useState(allColumns);
    const [isDefault, setIsDefault] = useState(false);

    const handleSave = () => {
        if (!layoutName) {
            alert("Por favor, dê um nome ao layout.");
            return;
        }
        const newLayout = { name: layoutName, columns: orderedColumns };
        setLayouts(prev => {
            const existing = prev.find(l => l.name === layoutName);
            if (existing) {
                return prev.map(l => l.name === layoutName ? newLayout : l);
            }
            return [...prev, newLayout];
        });
        if (isDefault) {
            setDefaultLayout(layoutName);
        }
        onSaveEdits(); // Salva as edições de dados também
        onClose();
    };
    
    const handleSelectAll = (checked) => {
        setVisibleColumns(checked ? allColumns : []);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Gerenciar Layout da Tabela">
             <div className="space-y-4">
                <p>Funcionalidade de layout em desenvolvimento.</p>
                <p>O botão "Salvar Alterações" foi movido para a tela principal para salvar as edições das células.</p>
            </div>
            <div className="mt-6 flex justify-end gap-4">
                <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-100 dark:hover:bg-gray-500">Fechar</button>
            </div>
        </Modal>
    );
};


// Componente Principal da Aplicação
export default function App() {
    const [view, setView] = useState('dashboard'); // 'dashboard' or 'campaign'
    const [selectedCampaignId, setSelectedCampaignId] = useState(null);
    const [campaigns, setCampaigns] = useState(initialCampaigns);
    const [pausedCampaigns, setPausedCampaigns] = useState(initialPausedCampaigns);
    const [theme, setTheme] = useState('light');
    const [XLSX, setXLSX] = useState(null);
    
    const [chartTemplates, setChartTemplates] = useState([
        { name: 'Visão Geral', metrics: ['Cliques', 'Conversões', 'Custo'] },
        { name: 'Análise de Custo', metrics: ['Custo', 'CPC méd.'] },
        { name: 'Análise de ROI', metrics: ['Custo', 'Valor conv.'] }
    ]);
    const [defaultTemplateName, setDefaultTemplateName] = useState('Visão Geral');

    const [tableLayouts, setTableLayouts] = useState([
        { name: 'Padrão', columns: campaigns.length > 0 && campaigns[0].data.length > 0 ? Object.keys(campaigns[0].data[0]) : [] }
    ]);
    const [defaultTableLayoutName, setDefaultTableLayoutName] = useState('Padrão');

    useEffect(() => {
        import('https://cdn.sheetjs.com/xlsx-0.20.2/package/xlsx.mjs')
            .then(xlsxModule => {
                setXLSX(xlsxModule);
            })
            .catch(err => {
                console.error("Falha ao carregar a biblioteca XLSX", err);
            });
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
    }, [theme]);

    const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

    const handleSelectCampaign = (id) => {
        setSelectedCampaignId(id);
        setView('campaign');
    };

    const handleBackToDashboard = () => {
        setSelectedCampaignId(null);
        setView('dashboard');
    };

    const updateCampaignData = (campaignId, newData) => {
        setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, data: newData } : c));
    };

    const addColumnToAllCampaigns = (columnName) => {
        const updatedCampaigns = campaigns.map(c => ({
            ...c,
            data: c.data.map(d => ({...d, [columnName]: ''}))
        }));
        setCampaigns(updatedCampaigns);
    };

    const selectedCampaign = campaigns.find(c => c.id === selectedCampaignId);

    return (
        <div className="bg-gray-100 dark:bg-gray-900 min-h-screen font-sans text-gray-900 dark:text-gray-200">
            <header className="bg-white dark:bg-gray-800 shadow-md sticky top-0 z-40">
                <nav className="container mx-auto px-6 py-3 flex justify-between items-center">
                    <div className="flex items-center gap-2 cursor-pointer" onClick={handleBackToDashboard}>
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
                        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Ads Analyzer</h1>
                    </div>
                    <button onClick={toggleTheme} className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700">
                        {theme === 'light' ? '🌙' : '☀️'}
                    </button>
                </nav>
            </header>
            <main className="container mx-auto p-4 md:p-6 lg:p-8">
                {view === 'dashboard' ? (
                    <Dashboard
                        campaigns={campaigns}
                        pausedCampaigns={pausedCampaigns}
                        setCampaigns={setCampaigns}
                        setPausedCampaigns={setPausedCampaigns}
                        onSelectCampaign={handleSelectCampaign}
                        XLSX={XLSX}
                    />
                ) : (
                    <CampaignDetail 
                        campaign={selectedCampaign} 
                        onBack={handleBackToDashboard}
                        updateCampaignData={updateCampaignData}
                        addColumnToAllCampaigns={addColumnToAllCampaigns}
                        chartTemplates={chartTemplates}
                        setChartTemplates={setChartTemplates}
                        defaultTemplateName={defaultTemplateName}
                        setDefaultTemplateName={setDefaultTemplateName}
                        tableLayouts={tableLayouts}
                        setTableLayouts={setTableLayouts}
                        defaultTableLayoutName={defaultTableLayoutName}
                        setDefaultTableLayoutName={setDefaultTableLayoutName}
                    />
                )}
            </main>
            <footer className="text-center py-4 text-sm text-gray-500 dark:text-gray-400">
                <p>&copy; {new Date().getFullYear()} Ads Analyzer. Todos os direitos reservados.</p>
            </footer>
        </div>
    );
}
