import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    X,
    Link as LinkIcon,
    Loader2,
    CheckCircle,
    AlertCircle,
    ChevronRight,
    ChevronDown,
    Search,
    BarChart3,
    Table2,
    CreditCard,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { useDashboardStore } from "../../store/dashboardStore";
import type { FieldMapping, JsonField, WidgetConfig, WidgetType } from "../../types/widget";

// ---- helpers (client side) ----
function parseJsonStructure(data: any, prefix: string = ""): JsonField[] {
    const fields: JsonField[] = [];
    if (data === null || data === undefined) return fields;

    if (Array.isArray(data)) {
        fields.push({
            path: prefix || "root",
            type: "array",
            value: data,
            isArray: true,
            arrayLength: data.length,
            children: data.length > 0 ? parseJsonStructure(data[0], `${prefix}[0]`) : [],
        });
        return fields;
    }

    if (typeof data === "object") {
        Object.keys(data).forEach((key) => {
            const path = prefix ? `${prefix}.${key}` : key;
            const value = data[key];
            const type = Array.isArray(value) ? "array" : typeof value;

            const field: JsonField = {
                path,
                type,
                value,
                isArray: Array.isArray(value),
                arrayLength: Array.isArray(value) ? value.length : undefined,
            };

            if (typeof value === "object" && value !== null) {
                field.children = parseJsonStructure(value, path);
            }

            fields.push(field);
        });
        return fields;
    }

    fields.push({ path: prefix || "value", type: typeof data, value: "", isArray: false });
    return fields;
}

async function testApiViaRoute(url: string, apiKey?: string) {
    const res = await fetch("/api/proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, apiKey, useCache: false }),
    });

    const json = await res.json().catch(() => null);

    if (!json) return { success: false, error: "Invalid server response." } as const;

    if (!json.ok) {
        return { success: false, error: json.error || "Request failed.", data: json.data } as const;
    }

    return { success: true, data: json.data } as const;
}

type Step = "config" | "fields";

interface EditWidgetModalProps {
    isOpen: boolean;
    onClose: () => void;
    widget: WidgetConfig | null;
}

export function EditWidgetModal({ isOpen, onClose, widget }: EditWidgetModalProps) {
    const { updateWidget } = useDashboardStore();

    const [step, setStep] = useState<Step>("config");

    const [name, setName] = useState("");
    const [apiUrl, setApiUrl] = useState("");
    const [apiKey, setApiKey] = useState("");
    const [refreshInterval, setRefreshInterval] = useState(30);
    const [widgetType, setWidgetType] = useState<WidgetType>("card");

    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<{ success: boolean; data?: any; error?: string } | null>(null);

    const [jsonFields, setJsonFields] = useState<JsonField[]>([]);
    const [selectedFields, setSelectedFields] = useState<FieldMapping[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());

    // hydrate from widget
    useEffect(() => {
        if (!isOpen || !widget) return;

        setStep("config");
        setName(widget.name || "");
        setApiUrl(widget.apiUrl || "");
        setApiKey(widget.apiKey || "");
        setRefreshInterval(widget.refreshInterval ?? 30);
        setWidgetType(widget.type ?? "card");

        setSelectedFields(widget.fields ?? []);
        setTestResult(null);
        setJsonFields([]);
        setSearchQuery("");
        setExpandedPaths(new Set());
    }, [isOpen, widget]);

    const canNext = useMemo(() => {
        // allow next if user already has fields or after successful test
        if (selectedFields.length > 0) return true;
        return !!testResult?.success;
    }, [selectedFields.length, testResult?.success]);

    const handleTestApi = async () => {
        if (!apiUrl) return;

        setTesting(true);
        setTestResult(null);

        const result = await testApiViaRoute(apiUrl, apiKey || undefined);

        if (!result.success) {
            setTestResult({ success: false, error: result.error });
            setJsonFields([]);
            setTesting(false);
            return;
        }

        setTestResult({ success: true, data: result.data });

        const fields = parseJsonStructure(result.data);
        setJsonFields(fields);

        // auto-expand first level for better UX
        const firstLevel = new Set<string>();
        fields.forEach((f) => firstLevel.add(f.path));
        setExpandedPaths(firstLevel);

        setTesting(false);
    };

    const toggleExpand = (path: string) => {
        setExpandedPaths((prev) => {
            const next = new Set(prev);
            next.has(path) ? next.delete(path) : next.add(path);
            return next;
        });
    };

    const toggleFieldSelection = (field: JsonField) => {
        const exists = selectedFields.find((f) => f.path === field.path);
        if (exists) {
            setSelectedFields(selectedFields.filter((f) => f.path !== field.path));
            return;
        }

        setSelectedFields([
            ...selectedFields,
            {
                path: field.path,
                label: field.path.split(".").pop() || field.path,
                format: field.type === "number" ? "number" : "text",
            },
        ]);
    };

    const updateFieldLabel = (path: string, label: string) => {
        setSelectedFields((prev) => prev.map((f) => (f.path === path ? { ...f, label } : f)));
    };

    const updateFieldFormat = (path: string, format: FieldMapping["format"]) => {
        setSelectedFields((prev) => prev.map((f) => (f.path === path ? { ...f, format } : f)));
    };

    const handleSave = () => {
        if (!widget) return;

        updateWidget(widget.id, {
            name: name || "Untitled Widget",
            type: widgetType,
            apiUrl,
            apiKey: apiKey || undefined,
            refreshInterval,
            fields: selectedFields,
        });

        onClose();
    };

    const renderFieldTree = (fields: JsonField[], depth: number = 0): React.ReactNode => {
        return fields
            .filter((field) => {
                if (!searchQuery) return true;
                return field.path.toLowerCase().includes(searchQuery.toLowerCase());
            })
            .map((field) => {
                const hasChildren = field.children && field.children.length > 0;
                const isExpanded = expandedPaths.has(field.path);
                const isSelected = selectedFields.some((f) => f.path === field.path);
                const isLeaf = !hasChildren || (field.type !== "object" && field.type !== "array");

                return (
                    <div key={field.path}>
                        <div
                            className={`flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted/50 cursor-pointer transition-colors ${isSelected ? "bg-primary/10 border border-primary/30" : ""
                                }`}
                            style={{ paddingLeft: `${depth * 16 + 8}px` }}
                        >
                            {hasChildren ? (
                                <button
                                    type="button"
                                    onClick={() => toggleExpand(field.path)}
                                    className="w-4 h-4 flex items-center justify-center text-muted-foreground"
                                >
                                    {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                </button>
                            ) : (
                                <div className="w-4" />
                            )}

                            <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => toggleFieldSelection(field)}
                                disabled={!isLeaf && field.type === "object"}
                            />

                            <span className="flex-1 text-sm font-mono truncate">
                                {field.path.split(".").pop()}
                            </span>

                            <Badge variant="secondary" className="text-xs font-normal">
                                {field.type}
                            </Badge>

                            {isLeaf && field.value !== undefined && (
                                <span className="text-xs text-muted-foreground truncate max-w-32 font-mono">
                                    {typeof field.value === "string"
                                        ? field.value.substring(0, 20)
                                        : JSON.stringify(field.value).substring(0, 20)}
                                </span>
                            )}
                        </div>

                        {hasChildren && isExpanded && <div>{renderFieldTree(field.children!, depth + 1)}</div>}
                    </div>
                );
            });
    };

    if (!isOpen || !widget) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex justify-center items-center bg-background/80 backdrop-blur-sm"
                onClick={onClose}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    transition={{ duration: 0.2 }}
                    className="w-[90%] md:w-full md:max-w-2xl md:max-h-[85vh] bg-card rounded-xl border border-border shadow-2xl overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-border">
                        <div>
                            <h2 className="text-lg font-semibold">Edit Widget</h2>
                            <p className="text-xs text-muted-foreground">Update API, fields and layout</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={onClose}>
                            <X className="w-4 h-4" />
                        </Button>
                    </div>

                    {/* Content */}
                    <ScrollArea className="h-[calc(100vh-16rem)] md:h-[60vh]">
                        <div className="p-4 space-y-6">
                            {step === "config" && (
                                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Widget Name</Label>
                                        <Input id="name" placeholder="e.g., Bitcoin Price Tracker" value={name} onChange={(e) => setName(e.target.value)} />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="apiUrl">API URL</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                id="apiUrl"
                                                placeholder="https://api.example.com/v1/data"
                                                value={apiUrl}
                                                onChange={(e) => setApiUrl(e.target.value)}
                                                className="flex-1"
                                            />
                                            <Button variant="outline" onClick={handleTestApi} disabled={!apiUrl || testing}>
                                                {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <LinkIcon className="w-4 h-4" />}
                                                <span className="ml-2">Test</span>
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="apiKey">API Key (optional)</Label>
                                        <Input id="apiKey" type="password" placeholder="Your API key" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
                                        <p className="text-xs text-muted-foreground">
                                            If your URL contains <span className="font-mono">{`{API_KEY}`}</span> or <span className="font-mono">{`{{API_KEY}}`}</span>, it will be replaced automatically.
                                        </p>
                                    </div>

                                    {testResult && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className={`flex items-center gap-2 p-3 rounded-lg ${testResult.success ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                                                }`}
                                        >
                                            {testResult.success ? (
                                                <>
                                                    <CheckCircle className="w-4 h-4" />
                                                    <span className="text-sm">API connection successful! {jsonFields.length} top-level fields found.</span>
                                                </>
                                            ) : (
                                                <>
                                                    <AlertCircle className="w-4 h-4" />
                                                    <span className="text-sm">{testResult.error}</span>
                                                </>
                                            )}
                                        </motion.div>
                                    )}

                                    <div className="space-y-2">
                                        <Label>Refresh Interval: {refreshInterval}s</Label>
                                        <Slider value={[refreshInterval]} onValueChange={(v) => setRefreshInterval(v[0])} min={5} max={300} step={5} />
                                        <p className="text-xs text-muted-foreground">Data will refresh every {refreshInterval} seconds</p>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Label>Display Mode</Label>
                                        <Tabs value={widgetType} onValueChange={(v: string) => setWidgetType(v as WidgetType)}>
                                            <TabsList className="flex h-12 justify-between py-2 w-full">
                                                <TabsTrigger value="card" className="w-full py-2 gap-3">
                                                    <CreditCard className="w-4 h-4" />
                                                    <span className='mt-0.5'>
                                                        Card
                                                    </span>
                                                </TabsTrigger>
                                                <TabsTrigger value="table" className="w-full py-2 gap-3">
                                                    <Table2 className="w-4 h-4" />
                                                    <span className='mt-0.5'>
                                                        Table
                                                    </span>
                                                </TabsTrigger>
                                                <TabsTrigger value="chart" className="w-full py-2 gap-3">
                                                    <BarChart3 className="w-4 h-4" />
                                                    <span className='mt-0.5'>
                                                        Chart
                                                    </span>
                                                </TabsTrigger>
                                            </TabsList>
                                        </Tabs>
                                    </div>
                                </motion.div>
                            )}

                            {step === "fields" && (
                                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex flex-col gap-2">
                                            <Label>Select Fields to Display</Label>
                                            <p className="text-xs text-muted-foreground">
                                                Test API to explore fields, then pick leaf paths.
                                            </p>
                                        </div>

                                        <Button variant="outline" size="sm" onClick={handleTestApi} disabled={!apiUrl || testing}>
                                            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <LinkIcon className="w-4 h-4" />}
                                            <span className="ml-2">Re-test</span>
                                        </Button>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="relative">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <Input placeholder="Search fields..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
                                        </div>
                                    </div>

                                    <div className="border border-border rounded-lg p-2 max-h-64 overflow-auto">
                                        {jsonFields.length > 0 ? (
                                            renderFieldTree(jsonFields)
                                        ) : (
                                            <p className="text-sm text-muted-foreground text-center py-4">
                                                Click <span className="font-medium">Re-test</span> to load fields from API.
                                            </p>
                                        )}
                                    </div>

                                    {selectedFields.length > 0 && (
                                        <div className="space-y-3">
                                            <Label>Configure Selected Fields</Label>

                                            {selectedFields.map((field) => (
                                                <div key={field.path} className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
                                                    <Input
                                                        value={field.label}
                                                        onChange={(e) => updateFieldLabel(field.path, e.target.value)}
                                                        className="flex-1"
                                                        placeholder="Display label"
                                                    />

                                                    <Select value={field.format} onValueChange={(v) => updateFieldFormat(field.path, v as FieldMapping["format"])}>
                                                        <SelectTrigger className="w-32">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="text">Text</SelectItem>
                                                            <SelectItem value="number">Number</SelectItem>
                                                            <SelectItem value="currency">Currency</SelectItem>
                                                            <SelectItem value="percentage">Percentage</SelectItem>
                                                            <SelectItem value="date">Date</SelectItem>
                                                        </SelectContent>
                                                    </Select>

                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => setSelectedFields((prev) => prev.filter((x) => x.path !== field.path))}
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </div>
                    </ScrollArea>

                    {/* Footer */}
                    <div className="flex items-center justify-between p-4 border-t border-border">
                        <div className="flex gap-1">
                            {(["config", "fields"] as Step[]).map((s) => (
                                <div key={s} className={`w-2 h-2 rounded-full transition-colors ${step === s ? "bg-primary" : "bg-muted"}`} />
                            ))}
                        </div>

                        <div className="flex gap-2">
                            {step === "config" ? (
                                <>
                                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                                    <Button onClick={() => setStep("fields")} disabled={!canNext}>
                                        Next
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button variant="outline" onClick={() => setStep("config")}>Back</Button>
                                    <Button onClick={handleSave} disabled={selectedFields.length === 0}>
                                        Save Changes
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
