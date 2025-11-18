import { useEffect, useRef, useState, useCallback } from "react";
import * as echarts from "echarts";
import Papa from "papaparse";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Download, Upload, Bell, BellOff } from "lucide-react";
import { toast } from "sonner";

interface DataPoint {
  timestamp: string;
  price: number;
  cvd: number;
}

interface Divergence {
  i1: number;
  i2: number;
}

export default function Home() {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const comparisonChartRef = useRef<HTMLDivElement | null>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);
  const comparisonChartInstance = useRef<echarts.ECharts | null>(null);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastDivergenceCount = useRef<{bull: number, bear: number}>({bull: 0, bear: 0});

  const [allData, setAllData] = useState<Record<string, DataPoint[]>>({});
  const [isMultiSymbol, setIsMultiSymbol] = useState(false);
  const [symbols, setSymbols] = useState<string[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string>("");
  const [comparisonSymbol, setComparisonSymbol] = useState<string>("");
  const [showComparison, setShowComparison] = useState(false);
  const [timeRange, setTimeRange] = useState<string>("24");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState<number>(60);
  const [enableNotifications, setEnableNotifications] = useState(false);
  const [extremaWindow, setExtremaWindow] = useState<number>(5); // 极值检测窗口
  const [divergenceSpan, setDivergenceSpan] = useState<number>(1); // 背离跨度（跳过多少个极值点）
  const [logs, setLogs] = useState<string[]>([]);
  const [dataSource, setDataSource] = useState<'url' | 'file' | 'local-path'>('local-path');
  const [dataUrl, setDataUrl] = useState<string>("");
  const [localPath, setLocalPath] = useState<string>("/Volumes/external/trade/高效cvd计算/cvd_monitor_speed/cvd_data_optimized");
  const [localFilename, setLocalFilename] = useState<string>("cvd_data_all.csv");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-50), `[${timestamp}] ${message}`]);
  };

  // 请求通知权限
  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      toast.error("浏览器不支持通知功能");
      return false;
    }

    if (Notification.permission === "granted") {
      return true;
    }

    if (Notification.permission !== "denied") {
      const permission = await Notification.requestPermission();
      return permission === "granted";
    }

    return false;
  };

  // 发送通知
  const sendNotification = (title: string, body: string) => {
    if (enableNotifications && Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/favicon.ico",
        badge: "/favicon.ico"
      });
    }
  };

  // 过滤数据根据时间范围
  const filterDataByTimeRange = (data: DataPoint[], hours: number): DataPoint[] => {
    if (hours === 0) return data;
    
    const now = new Date();
    const cutoffTime = new Date(now.getTime() - hours * 60 * 60 * 1000);
    
    return data.filter(d => {
      const dataTime = new Date(d.timestamp);
      return dataTime >= cutoffTime;
    });
  };

  // 查找局部极值（使用可调节的窗口大小）
  const findLocalExtrema = (arr: number[], window: number = 5) => {
    const highs: number[] = [];
    const lows: number[] = [];
    
    for (let i = window; i < arr.length - window; i++) {
      const curr = arr[i];
      let isHigh = true;
      let isLow = true;
      
      // 检查窗口内的所有点
      for (let j = i - window; j <= i + window; j++) {
        if (j === i) continue;
        if (arr[j] >= curr) isHigh = false;
        if (arr[j] <= curr) isLow = false;
      }
      
      if (isHigh) highs.push(i);
      if (isLow) lows.push(i);
    }
    
    return { highs, lows };
  };

  // 检测背离（支持可调节的跨度）
  const detectDivergences = (price: number[], cvd: number[], window: number = 5, span: number = 1) => {
    const { highs, lows } = findLocalExtrema(price, window);
    const bullDivs: Divergence[] = [];
    const bearDivs: Divergence[] = [];

    // 看涨背离（价格创新低，CVD未创新低）
    for (let i = 0; i < lows.length - span; i++) {
      const i1 = lows[i];
      const i2 = lows[i + span];
      const p1 = price[i1], p2 = price[i2];
      const c1 = cvd[i1], c2 = cvd[i2];
      if (p2 < p1 && c2 > c1) {
        bullDivs.push({ i1, i2 });
      }
    }

    // 看跌背离（价格创新高，CVD未创新高）
    for (let i = 0; i < highs.length - span; i++) {
      const i1 = highs[i];
      const i2 = highs[i + span];
      const p1 = price[i1], p2 = price[i2];
      const c1 = cvd[i1], c2 = cvd[i2];
      if (p2 > p1 && c2 < c1) {
        bearDivs.push({ i1, i2 });
      }
    }

    return { bullDivs, bearDivs };
  };

  // 导出图表为PNG
  const exportChart = (chartRef: echarts.ECharts | null, filename: string) => {
    if (!chartRef) {
      toast.error("图表未初始化");
      return;
    }

    const url = chartRef.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: '#fff'
    });

    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    
    toast.success(`图表已导出: ${filename}`);
    addLog(`导出图表: ${filename}`);
  };

  // 绘制图表
  const drawChart = useCallback((data: DataPoint[], symbolName: string = '', chartRef: React.RefObject<HTMLDivElement | null>, chartInstanceRef: React.MutableRefObject<echarts.ECharts | null>, showTitle: boolean = false) => {
    if (!chartRef.current) return;

    const timeRangeHours = parseInt(timeRange);
    const filteredData = filterDataByTimeRange(data, timeRangeHours);
    
    if (filteredData.length === 0) {
      addLog('警告: 所选时间范围内没有数据');
      return;
    }

    const timestamps = filteredData.map(d => d.timestamp);
    const price = filteredData.map(d => d.price);
    const cvd = filteredData.map(d => d.cvd);

    const priceMin = Math.min(...price);
    const priceMax = Math.max(...price);
    const priceRange = priceMax - priceMin;
    const priceMargin = priceRange * 0.05;
    const priceAxisMin = priceMin - priceMargin;
    const priceAxisMax = priceMax + priceMargin;

    // 确定价格的小数位数
    let priceDecimals = 2;
    if (priceMax < 1) {
      priceDecimals = 6;
    } else if (priceMax < 10) {
      priceDecimals = 4;
    }

    addLog(`${symbolName || '数据'} - 价格范围: ${priceMin.toFixed(priceDecimals)} - ${priceMax.toFixed(priceDecimals)}`);

    const { bullDivs, bearDivs } = detectDivergences(price, cvd, extremaWindow, divergenceSpan);
    addLog(`${symbolName || '数据'} - 看涨背离: ${bullDivs.length}, 看跌背离: ${bearDivs.length} (窗口:${extremaWindow}, 跨度:${divergenceSpan})`);

    // 检测新的背离信号
    const totalDivergences = bullDivs.length + bearDivs.length;
    const lastTotal = lastDivergenceCount.current.bull + lastDivergenceCount.current.bear;
    
    if (enableNotifications && totalDivergences > lastTotal) {
      const newBull = bullDivs.length - lastDivergenceCount.current.bull;
      const newBear = bearDivs.length - lastDivergenceCount.current.bear;
      
      if (newBull > 0) {
        sendNotification("🟢 检测到看涨背离", `${symbolName || '当前标的'}出现${newBull}个新的看涨背离信号`);
      }
      if (newBear > 0) {
        sendNotification("🔴 检测到看跌背离", `${symbolName || '当前标的'}出现${newBear}个新的看跌背离信号`);
      }
    }
    
    lastDivergenceCount.current = { bull: bullDivs.length, bear: bearDivs.length };

    const bullAreasPrice = bullDivs.map(div => [
      { xAxis: timestamps[div.i1] },
      { xAxis: timestamps[div.i2] }
    ] as [any, any]);
    const bearAreasPrice = bearDivs.map(div => [
      { xAxis: timestamps[div.i1] },
      { xAxis: timestamps[div.i2] }
    ] as [any, any]);

    if (!chartInstanceRef.current) {
      chartInstanceRef.current = echarts.init(chartRef.current);
    }

    const option: echarts.EChartsOption = {
      title: showTitle ? {
        text: symbolName ? `${symbolName} - 价格与CVD背离分析` : '价格与CVD背离分析',
        left: 'center',
        textStyle: { fontSize: 16 }
      } : undefined,
      tooltip: { 
        trigger: 'axis',
        formatter: (params: any) => {
          if (!Array.isArray(params) || params.length === 0) return '';
          const timestamp = params[0].axisValue;
          let result = `${timestamp}<br/>`;
          params.forEach((param: any) => {
            if (param.seriesName === 'Price') {
              result += `${param.marker}${param.seriesName}: ${param.value.toFixed(priceDecimals)}<br/>`;
            } else if (param.seriesName === 'CVD') {
              result += `${param.marker}${param.seriesName}: ${param.value.toFixed(2)}<br/>`;
            }
          });
          return result;
        }
      },
      legend: {
        data: ['Price', 'CVD', 'Bullish Zone', 'Bearish Zone'],
        top: showTitle ? 30 : 5
      },
      axisPointer: {
        link: [{ xAxisIndex: [0, 1] }]
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: [0, 1] },
        { type: 'slider', xAxisIndex: [0, 1] }
      ],
      grid: [
        { left: '8%', right: '4%', top: showTitle ? '12%' : '8%', height: '38%' },
        { left: '8%', right: '4%', top: showTitle ? '57%' : '53%', height: '33%' }
      ],
      xAxis: [
        {
          type: 'category',
          gridIndex: 0,
          data: timestamps,
          axisLabel: { show: false }
        },
        {
          type: 'category',
          gridIndex: 1,
          data: timestamps
        }
      ],
      yAxis: [
        { 
          type: 'value', 
          gridIndex: 0, 
          name: 'Price',
          min: priceAxisMin,
          max: priceAxisMax,
          scale: true,
          axisLabel: {
            formatter: (value: number) => value.toFixed(priceDecimals)
          }
        },
        { 
          type: 'value', 
          gridIndex: 1, 
          name: 'CVD',
          axisLabel: {
            formatter: (value: number) => value.toFixed(2)
          }
        }
      ],
      series: [
        {
          name: 'Price',
          type: 'line',
          xAxisIndex: 0,
          yAxisIndex: 0,
          data: price,
          showSymbol: false,
          lineStyle: { color: '#000' },
          z: 3
        },
        {
          name: 'CVD',
          type: 'line',
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: cvd,
          showSymbol: false,
          lineStyle: { color: '#3366cc' },
          z: 3
        },
        {
          name: 'Bullish Zone',
          type: 'line',
          xAxisIndex: 0,
          yAxisIndex: 0,
          data: [],
          showSymbol: false,
          lineStyle: { opacity: 0 },
          tooltip: { show: false },
          markArea: {
            silent: true,
            itemStyle: { color: 'rgba(0, 200, 0, 0.15)' },
            data: bullAreasPrice
          }
        },
        {
          name: 'Bearish Zone',
          type: 'line',
          xAxisIndex: 0,
          yAxisIndex: 0,
          data: [],
          showSymbol: false,
          lineStyle: { opacity: 0 },
          tooltip: { show: false },
          markArea: {
            silent: true,
            itemStyle: { color: 'rgba(255, 0, 0, 0.15)' },
            data: bearAreasPrice
          }
        },
        {
          type: 'line',
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: [],
          showSymbol: false,
          lineStyle: { opacity: 0 },
          tooltip: { show: false },
          markArea: {
            silent: true,
            itemStyle: { color: 'rgba(0, 200, 0, 0.10)' },
            data: bullAreasPrice
          }
        },
        {
          type: 'line',
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: [],
          showSymbol: false,
          lineStyle: { opacity: 0 },
          tooltip: { show: false },
          markArea: {
            silent: true,
            itemStyle: { color: 'rgba(255, 0, 0, 0.10)' },
            data: bearAreasPrice
          }
        }
      ]
    };

    chartInstanceRef.current.setOption(option, true);
  }, [timeRange, enableNotifications, extremaWindow, divergenceSpan]);

  // 解析CSV数据
  const parseData = (results: Papa.ParseResult<any>) => {
    const rows = results.data;
    if (!rows || rows.length === 0) {
      console.error('No rows in data');
      return null;
    }

    const header = rows[0];
    console.log('Header row:', header);
    const tsIdx = header.indexOf('timestamp');
    const symbolIdx = header.indexOf('symbol');
    const priceIdx = header.indexOf('price');
    const cvdIdx = header.indexOf('cvd');

    console.log('Column indices:', { tsIdx, symbolIdx, priceIdx, cvdIdx });
    
    if (tsIdx === -1 || priceIdx === -1 || cvdIdx === -1) {
      console.error('Required columns not found');
      return null;
    }

    // 多标的格式
    if (symbolIdx !== -1) {
      console.log('Detected multi-symbol format');
      const dataBySymbol: Record<string, DataPoint[]> = {};
      
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length === 0) continue;
        
        const ts = row[tsIdx];
        const symbol = row[symbolIdx];
        const p = parseFloat(row[priceIdx]);
        const c = parseFloat(row[cvdIdx]);
        
        if (!ts || !symbol || isNaN(p) || isNaN(c)) {
          if (i <= 5) console.log(`Row ${i} skipped:`, { ts, symbol, p, c, row });
          continue;
        }
        
        if (!dataBySymbol[symbol]) {
          dataBySymbol[symbol] = [];
        }
        
        dataBySymbol[symbol].push({ timestamp: ts, price: p, cvd: c });
      }

      const symbolList = Object.keys(dataBySymbol);
      console.log(`Found ${symbolList.length} symbols:`, symbolList);
      console.log('Data counts per symbol:', Object.fromEntries(
        symbolList.map(s => [s, dataBySymbol[s].length])
      ));

      for (const symbol in dataBySymbol) {
        dataBySymbol[symbol].sort((a, b) => 
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
        );
      }

      return { isMulti: true, data: dataBySymbol };
    }

    // 单标的格式
    const data: DataPoint[] = [];
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length === 0) continue;
      const ts = row[tsIdx];
      const p = parseFloat(row[priceIdx]);
      const c = parseFloat(row[cvdIdx]);
      if (!ts || isNaN(p) || isNaN(c)) continue;
      data.push({ timestamp: ts, price: p, cvd: c });
    }

    data.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    return { isMulti: false, data: { 'default': data } };
  };

  // 加载数据
  const loadData = useCallback(() => {
    if (dataSource === 'file' && uploadedFile) {
      addLog(`正在解析文件: ${uploadedFile.name}`);
      
      Papa.parse(uploadedFile, {
        header: false,
        skipEmptyLines: true,
        complete: (results: Papa.ParseResult<any>) => {
          addLog('CSV 解析完成');
          console.log('Parsed data:', results.data.slice(0, 5));
          processData(results);
        },
        error: (err: Error) => {
          addLog('解析出错: ' + err.message);
          toast.error('文件解析失败');
        }
      });
    } else if (dataSource === 'local-path') {
      const apiUrl = `/api/csv/${localFilename}?path=${encodeURIComponent(localPath)}`;
      addLog(`正在加载本地文件: ${localPath}/${localFilename}`);
      
      Papa.parse(apiUrl, {
        download: true,
        header: false,
        skipEmptyLines: true,
        complete: (results: Papa.ParseResult<any>) => {
          addLog('CSV 解析完成');
          console.log('Parsed data:', results.data.slice(0, 5));
          processData(results);
        },
        error: (err: Error) => {
          addLog('加载出错: ' + err.message);
          toast.error('数据加载失败');
        }
      });
    } else if (dataSource === 'url' && dataUrl) {
      addLog(`正在加载数据: ${dataUrl}`);
      
      Papa.parse(dataUrl, {
        download: true,
        header: false,
        skipEmptyLines: true,
        complete: (results: Papa.ParseResult<any>) => {
          addLog('CSV 解析完成');
          console.log('Parsed data:', results.data.slice(0, 5));
          processData(results);
        },
        error: (err: Error) => {
          addLog('加载出错: ' + err.message);
          toast.error('数据加载失败');
        }
      });
    }
  }, [dataSource, uploadedFile, dataUrl, localPath, localFilename]);

  // 处理解析后的数据
  const processData = (results: Papa.ParseResult<any>) => {
    console.log('Processing data, rows count:', results.data.length);
    const parsed = parseData(results);
    
    if (!parsed) {
      addLog('CSV 格式不正确');
      console.error('Parse failed, results:', results);
      toast.error('CSV格式不正确');
      return;
    }

    console.log('Parsed successfully:', parsed);
    setAllData(parsed.data);
    setIsMultiSymbol(parsed.isMulti);

    if (parsed.isMulti) {
      const symbolList = Object.keys(parsed.data);
      setSymbols(symbolList);
      addLog(`检测到多标的数据，共 ${symbolList.length} 个标的`);
      if (symbolList.length > 0) {
        setSelectedSymbol(symbolList[0]);
        if (symbolList.length > 1) {
          setComparisonSymbol(symbolList[1]);
        }
        drawChart(parsed.data[symbolList[0]], symbolList[0], chartRef, chartInstance, false);
      }
    } else {
      const data = parsed.data['default'];
      addLog(`检测到单标的数据，共 ${data.length} 行`);
      drawChart(data, '', chartRef, chartInstance, false);
    }
  };

  // 处理文件上传
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setDataSource('file');
      addLog(`选择文件: ${file.name}`);
      toast.success(`已选择文件: ${file.name}`);
      
      // 自动加载文件
      setTimeout(() => {
        Papa.parse(file, {
          header: false,
          skipEmptyLines: true,
          complete: (results: Papa.ParseResult<any>) => {
            addLog('CSV 解析完成');
            console.log('Parsed data:', results.data.slice(0, 5));
            processData(results);
          },
          error: (err: Error) => {
            addLog('解析出错: ' + err.message);
            toast.error('文件解析失败');
          }
        });
      }, 100);
    }
  };

  // 初始加载
  useEffect(() => {
    // URL模式和本地路径模式自动加载，文件模式需要用户手动选择
    if (dataSource === 'url' || dataSource === 'local-path') {
      loadData();
    }
    
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
      }
      if (comparisonChartInstance.current) {
        comparisonChartInstance.current.dispose();
      }
    };
  }, []);

  // 自动刷新
  useEffect(() => {
    if (autoRefresh) {
      addLog(`启动自动刷新，间隔: ${refreshInterval} 秒`);
      refreshTimerRef.current = setInterval(() => {
        addLog('自动刷新数据...');
        loadData();
      }, refreshInterval * 1000);
    } else {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
        addLog('已停止自动刷新');
      }
    }

    return () => {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
      }
    };
  }, [autoRefresh, refreshInterval, loadData]);

  // 时间范围或标的变化时重绘
  useEffect(() => {
    if (isMultiSymbol && selectedSymbol && allData[selectedSymbol]) {
      drawChart(allData[selectedSymbol], selectedSymbol, chartRef, chartInstance, false);
      
      if (showComparison && comparisonSymbol && allData[comparisonSymbol]) {
        drawChart(allData[comparisonSymbol], comparisonSymbol, comparisonChartRef, comparisonChartInstance, false);
      }
    } else if (!isMultiSymbol && allData['default']) {
      drawChart(allData['default'], '', chartRef, chartInstance, false);
    }
  }, [timeRange, selectedSymbol, comparisonSymbol, showComparison, allData, isMultiSymbol, drawChart]);

  // 对比视图切换时调整图表大小
  useEffect(() => {
    const resizeCharts = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
      if (comparisonChartInstance.current) {
        comparisonChartInstance.current.resize();
      }
    };

    // 延迟调整大小，确保DOM已更新
    const timer = setTimeout(resizeCharts, 100);
    
    // 监听窗口大小变化
    window.addEventListener('resize', resizeCharts);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', resizeCharts);
    };
  }, [showComparison]);

  // 通知权限变化
  useEffect(() => {
    if (enableNotifications) {
      requestNotificationPermission().then(granted => {
        if (granted) {
          toast.success("通知权限已授予");
          addLog("背离信号通知已启用");
        } else {
          setEnableNotifications(false);
          toast.error("通知权限被拒绝");
        }
      });
    } else {
      addLog("背离信号通知已禁用");
    }
  }, [enableNotifications]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="container max-w-7xl">
        <h1 className="text-3xl font-bold mb-6 text-center">价格与CVD背离可视化</h1>
        
        <Card className="p-4 mb-4">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2">
                <Label>数据源:</Label>
                <Select value={dataSource} onValueChange={(v) => setDataSource(v as 'url' | 'file' | 'local-path')}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="local-path">本地路径</SelectItem>
                    <SelectItem value="file">浏览器文件</SelectItem>
                    <SelectItem value="url">在线URL</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {dataSource === 'local-path' && (
                <>
                  <div className="flex items-center gap-2">
                    <Label>路径:</Label>
                    <Input
                      value={localPath}
                      onChange={(e) => setLocalPath(e.target.value)}
                      placeholder="/path/to/directory"
                      className="w-[400px]"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Label>文件名:</Label>
                    <Input
                      value={localFilename}
                      onChange={(e) => setLocalFilename(e.target.value)}
                      placeholder="data.csv"
                      className="w-[200px]"
                    />
                  </div>
                </>
              )}

              {dataSource === 'file' && (
                <div className="flex items-center gap-2">
                  <Label htmlFor="file-upload" className="cursor-pointer">
                    <div className="flex items-center gap-2 px-3 py-2 border rounded-md hover:bg-accent">
                      <Upload className="w-4 h-4" />
                      <span className="text-sm">选择文件</span>
                    </div>
                  </Label>
                  <Input
                    id="file-upload"
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {uploadedFile && (
                    <span className="text-sm text-muted-foreground">{uploadedFile.name}</span>
                  )}
                </div>
              )}

              {dataSource === 'url' && (
                <div className="flex items-center gap-2">
                  <Label>URL:</Label>
                  <Input
                    value={dataUrl}
                    onChange={(e) => setDataUrl(e.target.value)}
                    placeholder="https://example.com/data.csv"
                    className="w-[400px]"
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <Label>时间范围:</Label>
                <Select value={timeRange} onValueChange={setTimeRange}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">最近6小时</SelectItem>
                    <SelectItem value="24">最近24小时</SelectItem>
                    <SelectItem value="72">最近3天</SelectItem>
                    <SelectItem value="120">最近5天</SelectItem>
                    <SelectItem value="0">不限时间</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2">
                <Label>极值窗口:</Label>
                <Select value={extremaWindow.toString()} onValueChange={(v) => setExtremaWindow(parseInt(v))}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 (最敏感)</SelectItem>
                    <SelectItem value="3">3</SelectItem>
                    <SelectItem value="5">5 (默认)</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="15">15</SelectItem>
                    <SelectItem value="20">20 (最平滑)</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground">窗口越大，极值点越少</span>
              </div>

              <div className="flex items-center gap-2">
                <Label>背离跨度:</Label>
                <Select value={divergenceSpan.toString()} onValueChange={(v) => setDivergenceSpan(parseInt(v))}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 (相邻)</SelectItem>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="3">3</SelectItem>
                    <SelectItem value="4">4</SelectItem>
                    <SelectItem value="5">5 (长周期)</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground">跨度越大，背离区间越长</span>
              </div>

              {isMultiSymbol && (
                <>
                  <div className="flex items-center gap-2">
                    <Label>主标的:</Label>
                    <Select value={selectedSymbol} onValueChange={setSelectedSymbol}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {symbols.map(symbol => (
                          <SelectItem key={symbol} value={symbol}>{symbol}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {symbols.length > 1 && (
                    <>
                      <div className="flex items-center gap-2">
                        <Switch checked={showComparison} onCheckedChange={setShowComparison} />
                        <Label>对比视图</Label>
                      </div>

                      {showComparison && (
                        <div className="flex items-center gap-2">
                          <Label>对比标的:</Label>
                          <Select value={comparisonSymbol} onValueChange={setComparisonSymbol}>
                            <SelectTrigger className="w-[200px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {symbols.filter(s => s !== selectedSymbol).map(symbol => (
                                <SelectItem key={symbol} value={symbol}>{symbol}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2">
                <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
                <Label>自动刷新</Label>
              </div>

              <div className="flex items-center gap-2">
                <Label>间隔(秒):</Label>
                <Input 
                  type="number" 
                  value={refreshInterval} 
                  onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                  min={5}
                  max={300}
                  className="w-[80px]"
                />
              </div>

              <div className="flex items-center gap-2">
                <Switch 
                  checked={enableNotifications} 
                  onCheckedChange={setEnableNotifications}
                />
                {enableNotifications ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                <Label>背离通知</Label>
              </div>

              <Button onClick={loadData} variant="outline" size="sm">手动刷新</Button>
              
              <Button 
                onClick={() => exportChart(chartInstance.current, `cvd_chart_${selectedSymbol || 'main'}_${new Date().getTime()}.png`)}
                variant="outline"
                size="sm"
              >
                <Download className="w-4 h-4 mr-2" />
                导出主图
              </Button>

              {showComparison && (
                <Button 
                  onClick={() => exportChart(comparisonChartInstance.current, `cvd_chart_${comparisonSymbol}_${new Date().getTime()}.png`)}
                  variant="outline"
                  size="sm"
                >
                  <Download className="w-4 h-4 mr-2" />
                  导出对比图
                </Button>
              )}
            </div>
          </div>
        </Card>

        <div className={`grid ${showComparison ? 'grid-cols-2' : 'grid-cols-1'} gap-4 mb-4`}>
          <Card className="p-4">
            {isMultiSymbol && selectedSymbol && (
              <h3 className="text-lg font-semibold mb-2 text-center">{selectedSymbol}</h3>
            )}
            <div ref={chartRef} className="w-full h-[600px] rounded-lg bg-white" style={{ position: 'relative' }} />
          </Card>

          {showComparison && comparisonSymbol && (
            <Card className="p-4">
              <h3 className="text-lg font-semibold mb-2 text-center">{comparisonSymbol}</h3>
              <div ref={comparisonChartRef} className="w-full h-[600px] rounded-lg bg-white" style={{ position: 'relative' }} />
            </Card>
          )}
        </div>

        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-2">日志</h3>
          <div className="h-[200px] overflow-y-auto bg-muted p-3 rounded text-xs font-mono">
            {logs.map((log, i) => (
              <div key={i}>{log}</div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
