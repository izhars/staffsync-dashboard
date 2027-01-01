import React from 'react';
import axios from 'axios';
import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';

class NumberPlateApiCall extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      csvData: [],
      loading: false,
      error: '',
      fileName: '',
      progress: { current: 0, total: 0 }
    };
  }

  // Configuration for API calls
  config = {
    delayBetweenCalls: 500, // 500ms delay between calls
    timeout: 30000, // 30 seconds timeout
    maxRetries: 2, // Retry failed calls twice
    retryDelay: 1000, // 1 second wait before retry
    apiBaseUrl: 'http://localhost:5000/api/plate' // Backend proxy
  };

  styles = {
    container: {
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '30px 20px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      backgroundColor: '#f0f2f5',
      minHeight: '100vh'
    },
    header: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '40px',
      borderRadius: '20px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
      marginBottom: '30px',
      color: 'white'
    },
    title: {
      fontSize: '36px',
      fontWeight: '700',
      marginBottom: '10px',
      letterSpacing: '-0.5px'
    },
    subtitle: {
      fontSize: '16px',
      opacity: '0.95',
      fontWeight: '300'
    },
    uploadBox: {
      background: 'white',
      border: '3px dashed #cbd5e0',
      borderRadius: '16px',
      padding: '50px',
      textAlign: 'center',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      marginBottom: '25px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
    },
    uploadIcon: {
      fontSize: '64px',
      color: '#667eea',
      marginBottom: '20px'
    },
    uploadText: {
      fontSize: '20px',
      color: '#2d3748',
      fontWeight: '600',
      marginBottom: '10px'
    },
    uploadSubtext: {
      fontSize: '14px',
      color: '#718096'
    },
    hiddenInput: {
      display: 'none'
    },
    buttonContainer: {
      display: 'flex',
      gap: '15px',
      justifyContent: 'center',
      marginBottom: '30px',
      flexWrap: 'wrap'
    },
    button: {
      padding: '14px 28px',
      fontSize: '16px',
      fontWeight: '600',
      border: 'none',
      borderRadius: '12px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
    },
    primaryButton: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white'
    },
    pdfButton: {
      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      color: 'white'
    },
    csvButton: {
      background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      color: 'white'
    },
    testButton: {
      background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      color: 'white'
    },
    disabledButton: {
      opacity: 0.6,
      cursor: 'not-allowed',
      pointerEvents: 'none'
    },
    statsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
      gap: '20px',
      marginBottom: '30px'
    },
    statCard: {
      background: 'white',
      padding: '25px',
      borderRadius: '16px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
      textAlign: 'center'
    },
    statLabel: {
      fontSize: '14px',
      color: '#718096',
      textTransform: 'uppercase',
      letterSpacing: '1px',
      marginBottom: '10px'
    },
    statValue: {
      fontSize: '36px',
      fontWeight: '700',
      color: '#2d3748'
    },
    tableContainer: {
      background: 'white',
      borderRadius: '16px',
      overflow: 'hidden',
      boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: '14px'
    },
    th: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      padding: '18px',
      textAlign: 'left',
      fontWeight: '600',
      position: 'sticky',
      top: 0
    },
    td: {
      padding: '16px',
      borderBottom: '1px solid #e2e8f0'
    },
    extractedValue: {
      background: '#c6f6d5',
      color: '#22543d',
      padding: '6px 12px',
      borderRadius: '20px',
      fontSize: '13px',
      fontWeight: '600',
      display: 'inline-block',
      fontFamily: 'monospace'
    },
    blacklistValue: {
      background: '#fed7d7',
      color: '#742a2a',
      padding: '6px 12px',
      borderRadius: '20px',
      fontSize: '13px',
      fontWeight: '600',
      display: 'inline-block',
      fontFamily: 'monospace'
    },
    nullValue: {
      background: '#e2e8f0',
      color: '#4a5568',
      padding: '6px 12px',
      borderRadius: '20px',
      fontSize: '13px',
      fontWeight: '600',
      display: 'inline-block'
    },
    progressContainer: {
      background: 'white',
      padding: '20px',
      borderRadius: '12px',
      marginBottom: '20px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
    },
    progressBar: {
      width: '100%',
      height: '10px',
      background: '#e2e8f0',
      borderRadius: '10px',
      overflow: 'hidden'
    },
    progressFill: {
      height: '100%',
      background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
      borderRadius: '10px',
      transition: 'width 0.3s ease'
    },
    errorBox: {
      background: '#fff5f5',
      color: '#c53030',
      padding: '15px',
      borderRadius: '10px',
      marginBottom: '20px',
      border: '1px solid #fc8181',
      fontSize: '14px'
    },
    successBox: {
      background: '#f0fff4',
      color: '#22543d',
      padding: '15px',
      borderRadius: '10px',
      marginBottom: '20px',
      border: '1px solid #68d391',
      fontSize: '14px'
    },
    configPanel: {
      background: 'white',
      padding: '20px',
      borderRadius: '12px',
      marginBottom: '20px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
    },
    configGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '15px',
      marginTop: '15px'
    },
    configItem: {
      display: 'flex',
      flexDirection: 'column',
      gap: '5px'
    },
    configLabel: {
      fontSize: '13px',
      fontWeight: '600',
      color: '#4a5568'
    },
    configInput: {
      padding: '8px 12px',
      border: '2px solid #e2e8f0',
      borderRadius: '8px',
      fontSize: '14px',
      fontFamily: 'monospace'
    }
  };

  parseCSV = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const buffer = e.target.result;
          let json = [];
          if (file.name && file.name.toLowerCase().endsWith('.csv')) {
            const text = new TextDecoder().decode(buffer);
            json = text.split(/\r?\n/).map((line) => line.split(',').map((c) => c.trim()));
          } else {
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.load(buffer);
            const worksheet = workbook.worksheets[0];
            if (worksheet) {
              worksheet.eachRow((row) => {
                const rowArr = [];
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                  rowArr[colNumber - 1] = cell.value ?? '';
                });
                json.push(rowArr);
              });
            }
          }

          const ids = [];
          
          json.forEach(row => {
            if (Array.isArray(row)) {
              row.forEach(cell => {
                if (cell && cell.toString().trim() !== '') {
                  let cleanId = cell.toString().trim();
                  // Skip page markers and invalid entries
                  if (!cleanId.toLowerCase().startsWith('page') && 
                      !cleanId.toLowerCase().includes('cash') && 
                      !cleanId.toLowerCase().includes('pass') &&
                      !cleanId.toLowerCase().includes('baba') &&
                      cleanId.length > 4) {
                    ids.push(cleanId);
                  }
                }
              });
            }
          });

          // Remove duplicates
          const uniqueIds = [...new Set(ids)];
          
          const initialData = uniqueIds.map(id => ({
            id,
            extractedValue: null,
            blacklistInfo: null, // New column for Blacklist information
            status: 'pending',
            error: null,
            rawResponse: null
          }));

          resolve(initialData);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    this.setState({ 
      fileName: file.name, 
      error: '', 
      loading: true 
    });

    try {
      const data = await this.parseCSV(file);
      this.setState({ 
        csvData: data, 
        progress: { current: 0, total: data.length },
        loading: false 
      });
      console.log(`✅ Loaded ${data.length} unique IDs from CSV`);
    } catch (err) {
      this.setState({ 
        error: 'Error parsing CSV file. Please check the format.', 
        loading: false 
      });
      console.error('CSV Parse Error:', err);
    }
  };

  extractBlacklistInfo = (responseString) => {
    try {
      // Format: "34161FA820328E40189BB000#VC4#RJ14GA0638#E28011052000735BEA490A36#RJ14GA0638#I#06#Blacklist#000#"
      if (!responseString) return null;
      
      // Split by # delimiter
      const parts = responseString.split('#');
      
      // Find the Blacklist value (usually at index 7 or 8)
      for (let i = 0; i < parts.length; i++) {
        if (parts[i] === 'Blacklist') {
          // Return the full Blacklist segment including the value after it
          const blacklistSegment = `#${parts[i]}#${parts[i + 1] || ''}#`;
          return blacklistSegment;
        }
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error extracting Blacklist info:', error);
      return null;
    }
  };

  extractValueFromResponse = (response) => {
    try {
      console.log('🔍 Raw API Response:', response);
      
      if (!response) return null;
      
      let responseString = '';
      
      // Convert response to string
      if (typeof response === 'object') {
        responseString = JSON.stringify(response);
      } else if (typeof response === 'string') {
        responseString = response;
      } else {
        responseString = String(response);
      }
      
      // Clean the response
      responseString = responseString.trim();
      
      // Remove any wrapping quotes
      if (responseString.startsWith('"') && responseString.endsWith('"')) {
        responseString = responseString.slice(1, -1);
      }
      
      console.log('🔍 Cleaned Response:', responseString);
      
      // Check if empty or null
      if (!responseString || 
          responseString.toLowerCase() === 'null' || 
          responseString === '' || 
          responseString === '0') {
        return null;
      }
      
      // Extract the first part before the first #
      // Format: "34161FA820328A52031EF420#VC4#HR12345678#..."
      if (responseString.includes('#')) {
        const parts = responseString.split('#');
        const extractedValue = parts[0].trim();
        
        console.log('✅ Extracted Value:', extractedValue);
        
        // Validate extracted value (should be alphanumeric)
        if (extractedValue && extractedValue.length > 0 && /^[A-Za-z0-9]+$/.test(extractedValue)) {
          return extractedValue;
        }
      }
      
      // If no # delimiter, return the whole string if it looks valid
      if (/^[A-Za-z0-9]+$/.test(responseString) && responseString.length > 5) {
        console.log('✅ Returning whole string:', responseString);
        return responseString;
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error extracting value:', error);
      return null;
    }
  };

  makeApiCall = async (id, retryCount = 0) => {
    try {
      console.log(`📡 API Call for ${id} (attempt ${retryCount + 1}/${this.config.maxRetries + 1})`);
      
      const response = await axios({
        method: 'get',
        url: `${this.config.apiBaseUrl}?plateNumber=${encodeURIComponent(id)}`,
        timeout: this.config.timeout,
        responseType: 'text'
      });

      console.log(`✅ Success for ${id}:`, response.data);
      return { success: true, data: response.data };
      
    } catch (err) {
      console.error(`❌ Error for ${id} (attempt ${retryCount + 1}):`, err.message);
      
      // Retry logic
      if (retryCount < this.config.maxRetries) {
        console.log(`🔄 Retrying ${id} in ${this.config.retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        return this.makeApiCall(id, retryCount + 1);
      }
      
      return { 
        success: false, 
        error: err.response?.data?.error || err.message || 'API call failed' 
      };
    }
  };

  processIds = async () => {
    const { csvData } = this.state;
    
    if (csvData.length === 0) {
      this.setState({ error: 'Please upload a CSV file first.' });
      return;
    }

    this.setState({ loading: true, error: '' });
    console.log(`🚀 Starting to process ${csvData.length} IDs...`);

    const updatedData = [...csvData];
    let processed = 0;
    let successCount = 0;
    let failedCount = 0;
    let noDataCount = 0;
    let blacklistCount = 0;

    for (let i = 0; i < updatedData.length; i++) {
      const item = updatedData[i];
      
      // Update status to processing
      updatedData[i] = { ...item, status: 'processing', error: null };
      this.setState({ 
        csvData: updatedData, 
        progress: { current: processed, total: updatedData.length } 
      });

      // Make API call with retry logic
      const result = await this.makeApiCall(item.id);
      
      if (result.success) {
        const extractedValue = this.extractValueFromResponse(result.data);
        const blacklistInfo = this.extractBlacklistInfo(result.data);
        
        if (extractedValue) {
          successCount++;
          if (blacklistInfo) {
            blacklistCount++;
          }
        } else {
          noDataCount++;
        }
        
        updatedData[i] = {
          ...item,
          extractedValue: extractedValue,
          blacklistInfo: blacklistInfo, // Store Blacklist information
          status: extractedValue ? 'completed' : 'no_data',
          error: null,
          rawResponse: result.data
        };
      } else {
        failedCount++;
        updatedData[i] = {
          ...item,
          extractedValue: null,
          blacklistInfo: null,
          status: 'failed',
          error: result.error,
          rawResponse: null
        };
      }

      processed++;
      this.setState({ 
        csvData: updatedData, 
        progress: { current: processed, total: updatedData.length } 
      });
      
      // Add configurable delay between calls
      if (i < updatedData.length - 1) {
        await new Promise(resolve => setTimeout(resolve, this.config.delayBetweenCalls));
      }
    }

    this.setState({ loading: false });
    console.log(`✅ Processing complete!`);
    console.log(`📊 Stats: ${successCount} success, ${noDataCount} no data, ${failedCount} failed, ${blacklistCount} blacklist`);
    
    // Show completion alert
    alert(`Processing Complete!\n\nSuccessful: ${successCount}\nNo Data: ${noDataCount}\nFailed: ${failedCount}\nBlacklist: ${blacklistCount}\nTotal: ${processed}`);
  };

  testSingleId = async () => {
    const { csvData } = this.state;
    if (csvData.length === 0) {
      alert('Please upload a CSV file first!');
      return;
    }
    
    const testId = csvData[0].id;
    console.log('🧪 ====== TESTING SINGLE ID ======');
    console.log('🧪 Testing API with ID:', testId);
    
    this.setState({ loading: true, error: '' });
    
    const result = await this.makeApiCall(testId);
    
    if (result.success) {
      console.log('📦 Raw Response:', result.data);
      const extracted = this.extractValueFromResponse(result.data);
      const blacklistInfo = this.extractBlacklistInfo(result.data);
      console.log('📦 Extracted Value:', extracted);
      console.log('📦 Blacklist Info:', blacklistInfo);
      console.log('🧪 ====== TEST COMPLETE ======');
      
      alert(
        `✅ Test Successful for ID: ${testId}\n\n` +
        `Raw Response:\n${result.data}\n\n` +
        `Extracted Value: ${extracted || 'NULL'}\n` +
        `Blacklist Info: ${blacklistInfo || 'NULL'}\n\n` +
        `Check console for detailed logs.`
      );
    } else {
      console.log('❌ Test Failed:', result.error);
      console.log('🧪 ====== TEST COMPLETE ======');
      
      this.setState({ 
        error: `API Error: ${result.error}. Make sure the backend proxy server is running on http://localhost:5000` 
      });
      
      alert(
        `❌ Test Failed for ID: ${testId}\n\n` +
        `Error: ${result.error}\n\n` +
        `Make sure:\n1. Backend server is running (npm run server)\n2. Server is on http://localhost:5000\n\nCheck console for details.`
      );
    }
    
    this.setState({ loading: false });
  };

  updateConfig = (key, value) => {
    this.config[key] = parseInt(value) || 0;
    this.forceUpdate();
  };

  downloadPDF = () => {
    const { csvData, fileName } = this.state;
    if (csvData.length === 0) return;

    const doc = new jsPDF();
    let y = 20;

    // Title
    doc.setFontSize(24);
    doc.setTextColor(102, 126, 234);
    doc.text('Number Plate Processing Results', 20, y);
    y += 15;

    // File info
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`File: ${fileName || 'processed_ids'}`, 20, y);
    y += 8;
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, y);
    y += 8;
    doc.text(`Total Records: ${csvData.length}`, 20, y);
    y += 8;
    const stats = this.getStats();
    doc.text(`Successful: ${stats.withData} | No Data: ${stats.noData} | Failed: ${stats.failed} | Blacklist: ${stats.blacklist}`, 20, y);
    y += 15;

    // Headers
    doc.setFillColor(102, 126, 234);
    doc.rect(20, y - 5, 170, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text('Plate Number', 25, y);
    doc.text('Tag ID', 75, y);
    doc.text('Blacklist', 125, y);
    doc.text('Status', 165, y);
    y += 15;

    // Data
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    
    csvData.forEach((item) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
        // Re-add headers on new page
        doc.setFillColor(102, 126, 234);
        doc.rect(20, y - 5, 170, 10, 'F');
        doc.setTextColor(255, 255, 255);
        doc.text('Plate Number', 25, y);
        doc.text('Tag ID', 75, y);
        doc.text('Blacklist', 125, y);
        doc.text('Status', 165, y);
        y += 15;
        doc.setTextColor(0, 0, 0);
      }

      doc.text(item.id.substring(0, 20), 25, y);
      doc.text(item.extractedValue ? item.extractedValue.substring(0, 18) : 'null', 75, y);
      
      // Blacklist info
      let blacklistText = item.blacklistInfo ? 'Yes' : 'No';
      if (item.blacklistInfo) {
        blacklistText = item.blacklistInfo.includes('Blacklist') ? 'Blacklist' : 'Yes';
      }
      doc.text(blacklistText, 125, y);
      
      // Status
      let statusText = '';
      if (item.status === 'completed') statusText = 'OK';
      else if (item.status === 'no_data') statusText = 'No Data';
      else if (item.status === 'failed') statusText = 'Failed';
      else statusText = item.status;
      
      doc.text(statusText, 165, y);
      y += 7;
    });

    doc.save(`number_plate_results_${Date.now()}.pdf`);
    console.log('📄 PDF downloaded successfully');
  };

  downloadCSV = () => {
    const { csvData } = this.state;
    if (csvData.length === 0) return;

    const headers = ['Plate Number', 'Tag ID', 'Blacklist Info', 'Status', 'Error', 'Timestamp'];
    const timestamp = new Date().toISOString();
    
    const rows = csvData.map(item => [
      item.id,
      item.extractedValue || 'null',
      item.blacklistInfo || 'null',
      item.status,
      item.error || '',
      timestamp
    ]);

    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
      csvContent += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `number_plate_results_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    console.log('📊 CSV downloaded successfully');
  };

  getStats = () => {
    const { csvData } = this.state;
    const total = csvData.length;
    const completed = csvData.filter(item => item.status === 'completed').length;
    const failed = csvData.filter(item => item.status === 'failed').length;
    const pending = csvData.filter(item => item.status === 'pending').length;
    const processing = csvData.filter(item => item.status === 'processing').length;
    const noData = csvData.filter(item => item.status === 'no_data').length;
    const withData = csvData.filter(item => item.extractedValue !== null).length;
    const blacklist = csvData.filter(item => item.blacklistInfo !== null).length;

    return { total, completed, failed, pending, processing, noData, withData, blacklist };
  };

  render() {
    const { csvData, loading, error, fileName, progress } = this.state;
    const stats = this.getStats();

    return (
      <div style={this.styles.container}>
        {/* Header */}
        <div style={this.styles.header}>
          <h1 style={this.styles.title}>NumberPlate API Processor</h1>
          <p style={this.styles.subtitle}>
            Intelligent ID Processing System • Upload CSV • Extract Tag Numbers • Track Blacklist • Download Results
          </p>
        </div>

        {/* Server Status */}
        <div style={this.styles.successBox}>
          <strong>✅ Server:</strong> Using backend proxy at {this.config.apiBaseUrl}
          <div style={{ fontSize: '12px', marginTop: '5px', opacity: 0.8 }}>
            Make sure to run: <code style={{ background: '#22543d20', padding: '2px 6px', borderRadius: '4px' }}>npm run server</code> in a separate terminal
          </div>
        </div>

        {/* Configuration Panel */}
        <div style={this.styles.configPanel}>
          <div style={{ fontSize: '18px', fontWeight: '600', color: '#2d3748', marginBottom: '5px' }}>
            ⚙️ API Configuration
          </div>
          <div style={{ fontSize: '13px', color: '#718096', marginBottom: '15px' }}>
            Adjust these settings to optimize API call performance
          </div>
          <div style={this.styles.configGrid}>
            <div style={this.styles.configItem}>
              <label style={this.styles.configLabel}>Delay Between Calls (ms)</label>
              <input
                type="number"
                value={this.config.delayBetweenCalls}
                onChange={(e) => this.updateConfig('delayBetweenCalls', e.target.value)}
                style={this.styles.configInput}
                min="0"
                step="100"
              />
            </div>
            <div style={this.styles.configItem}>
              <label style={this.styles.configLabel}>Request Timeout (ms)</label>
              <input
                type="number"
                value={this.config.timeout}
                onChange={(e) => this.updateConfig('timeout', e.target.value)}
                style={this.styles.configInput}
                min="1000"
                step="1000"
              />
            </div>
            <div style={this.styles.configItem}>
              <label style={this.styles.configLabel}>Max Retries</label>
              <input
                type="number"
                value={this.config.maxRetries}
                onChange={(e) => this.updateConfig('maxRetries', e.target.value)}
                style={this.styles.configInput}
                min="0"
                max="5"
              />
            </div>
          </div>
        </div>

        {/* Upload Area */}
        <div 
          style={this.styles.uploadBox}
          onClick={() => document.getElementById('csvInput').click()}
          onMouseEnter={(e) => e.currentTarget.style.borderColor = '#667eea'}
          onMouseLeave={(e) => e.currentTarget.style.borderColor = '#cbd5e0'}
        >
          <input
            id="csvInput"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={this.handleFileUpload}
            style={this.styles.hiddenInput}
          />
          <div style={this.styles.uploadIcon}>📂</div>
          <div style={this.styles.uploadText}>
            {fileName || 'Drop your CSV file here or click to browse'}
          </div>
          <div style={this.styles.uploadSubtext}>
            Supports CSV/Excel files • {csvData.length} IDs loaded
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div style={this.styles.errorBox}>
            <strong>⚠️ Error: </strong> {error}
          </div>
        )}

        {/* Stats Grid */}
        {csvData.length > 0 && (
          <div style={this.styles.statsGrid}>
            <div style={this.styles.statCard}>
              <div style={this.styles.statLabel}>Total IDs</div>
              <div style={this.styles.statValue}>{stats.total}</div>
            </div>
            <div style={this.styles.statCard}>
              <div style={this.styles.statLabel}>Completed</div>
              <div style={this.styles.statValue}>{stats.completed}</div>
            </div>
            <div style={this.styles.statCard}>
              <div style={this.styles.statLabel}>With Data</div>
              <div style={this.styles.statValue}>{stats.withData}</div>
            </div>
            <div style={this.styles.statCard}>
              <div style={this.styles.statLabel}>No Data</div>
              <div style={this.styles.statValue}>{stats.noData}</div>
            </div>
            <div style={this.styles.statCard}>
              <div style={this.styles.statLabel}>Blacklist</div>
              <div style={this.styles.statValue}>{stats.blacklist}</div>
            </div>
            <div style={this.styles.statCard}>
              <div style={this.styles.statLabel}>Failed</div>
              <div style={this.styles.statValue}>{stats.failed}</div>
            </div>
          </div>
        )}

        {/* Progress Bar */}
        {progress.current > 0 && (
          <div style={this.styles.progressContainer}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ fontWeight: '600', color: '#4a5568' }}>
                Processing Progress: {progress.current}/{progress.total}
              </span>
              <span style={{ fontWeight: '700', color: '#667eea' }}>
                {Math.round((progress.current / progress.total) * 100)}%
              </span>
            </div>
            <div style={this.styles.progressBar}>
              <div 
                style={{
                  ...this.styles.progressFill,
                  width: `${(progress.current / progress.total) * 100}%`
                }}
              />
            </div>
            {loading && (
              <div style={{ marginTop: '10px', fontSize: '13px', color: '#718096', textAlign: 'center' }}>
                ⏳ Estimated time remaining: {Math.ceil((progress.total - progress.current) * this.config.delayBetweenCalls / 1000)} seconds
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        {csvData.length > 0 && (
          <div style={this.styles.buttonContainer}>
            <button
              onClick={this.testSingleId}
              disabled={loading || csvData.length === 0}
              style={{
                ...this.styles.button,
                ...this.styles.testButton,
                ...((loading || csvData.length === 0) ? this.styles.disabledButton : {})
              }}
            >
              🧪 Test First ID
            </button>
            <button
              onClick={this.processIds}
              disabled={loading}
              style={{
                ...this.styles.button,
                ...this.styles.primaryButton,
                ...(loading ? this.styles.disabledButton : {})
              }}
            >
              {loading ? '⏳ Processing...' : '🚀 Start Processing All'}
            </button>
            <button
              onClick={this.downloadPDF}
              disabled={csvData.length === 0 || loading || stats.completed === 0}
              style={{
                ...this.styles.button,
                ...this.styles.pdfButton,
                ...((csvData.length === 0 || loading || stats.completed === 0) ? this.styles.disabledButton : {})
              }}
            >
              📄 Download PDF
            </button>
            <button
              onClick={this.downloadCSV}
              disabled={csvData.length === 0 || loading || stats.completed === 0}
              style={{
                ...this.styles.button,
                ...this.styles.csvButton,
                ...((csvData.length === 0 || loading || stats.completed === 0) ? this.styles.disabledButton : {})
              }}
            >
              📊 Download CSV
            </button>
          </div>
        )}

        {/* Data Table */}
        {csvData.length > 0 && (
          <div style={this.styles.tableContainer}>
            <div style={{ overflowX: 'auto', maxHeight: '500px' }}>
              <table style={this.styles.table}>
                <thead>
                  <tr>
                    <th style={this.styles.th}>#</th>
                    <th style={this.styles.th}>Plate Number</th>
                    <th style={this.styles.th}>Extracted Tag ID</th>
                    <th style={this.styles.th}>Blacklist Info</th>
                    <th style={this.styles.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {csvData.map((item, index) => (
                    <tr key={index} style={{ 
                      backgroundColor: index % 2 === 0 ? '#fafafa' : 'white',
                      transition: 'background-color 0.3s'
                    }}>
                      <td style={this.styles.td}>{index + 1}</td>
                      <td style={{...this.styles.td, fontFamily: 'monospace', fontWeight: '600'}}>
                        {item.id}
                      </td>
                      <td style={this.styles.td}>
                        {item.extractedValue ? (
                          <span style={this.styles.extractedValue}>
                            {item.extractedValue}
                          </span>
                        ) : (
                          <span style={this.styles.nullValue}>
                            NULL
                          </span>
                        )}
                      </td>
                      <td style={this.styles.td}>
                        {item.blacklistInfo ? (
                          <span style={this.styles.blacklistValue}>
                            {item.blacklistInfo}
                          </span>
                        ) : (
                          <span style={this.styles.nullValue}>
                            No Blacklist
                          </span>
                        )}
                      </td>
                      <td style={this.styles.td}>
                        {item.status === 'completed' && '✅ Success'}
                        {item.status === 'no_data' && '⚠️ No Data'}
                        {item.status === 'processing' && '⏳ Processing...'}
                        {item.status === 'failed' && `❌ Failed`}
                        {item.status === 'pending' && '⏸️ Pending'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Info */}
        {csvData.length > 0 && !loading && progress.current === progress.total && progress.total > 0 && (
          <div style={{ 
            marginTop: '20px', 
            padding: '15px', 
            background: '#f7fafc', 
            borderRadius: '10px',
            textAlign: 'center',
            fontSize: '14px',
            color: '#4a5568'
          }}>
            ✅ Processing completed at {new Date().toLocaleString()}
          </div>
        )}
      </div>
    );
  }
}

export default NumberPlateApiCall;