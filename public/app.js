/**
 * CARBON TRACK AI - Frontend Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- State management ---
  const state = {
    currentTab: 'commute-section',
    config: { geminiEnabled: false },
    inputs: {
      dailyDistanceKm: 30,
      vehicleType: 'petrol_car',
      monthlyElectricityKwh: 350,
      monthlyGasKwh: 200,
      hasSolar: false,
      dietType: 'medium_meat',
      highFoodWaste: false
    },
    originalTotal: 4500, // Default placeholders
    currentTotal: 4500,
    breakdown: { commute: 1200, energy: 2100, diet: 1200 },
    treeEquivalents: 205,
    insights: [],
    completedInsights: new Set()
  };

  // --- Element Bindings ---
  const themeToggle = document.getElementById('theme-toggle');
  const tabs = document.querySelectorAll('.tab-btn');
  const fieldsets = document.querySelectorAll('.tab-pane');
  const form = document.getElementById('footprint-form');
  const nextBtn = document.getElementById('next-btn');
  const prevBtn = document.getElementById('prev-btn');
  const submitBtn = document.getElementById('submit-btn');
  const downloadReportBtn = document.getElementById('download-report-btn');
  
  // Real-time Sliders
  const sliders = {
    dailyDistanceKm: { input: document.getElementById('dailyDistanceKm'), val: document.getElementById('distance-val'), unit: 'km' },
    monthlyElectricityKwh: { input: document.getElementById('monthlyElectricityKwh'), val: document.getElementById('electricity-val'), unit: 'kWh' },
    monthlyGasKwh: { input: document.getElementById('monthlyGasKwh'), val: document.getElementById('gas-val'), unit: 'kWh' }
  };

  // Dashboard outputs
  const totalVal = document.getElementById('total-val');
  const footprintBadge = document.getElementById('footprint-badge');
  const parisComp = document.getElementById('paris-comparison');
  const treesVal = document.getElementById('trees-val');
  const gaugeCircle = document.getElementById('gauge-circle');
  const srAnnouncer = document.getElementById('sr-announcer');
  
  // Breakdown fills
  const breakdownCommuteVal = document.getElementById('breakdown-commute-val');
  const breakdownCommuteFill = document.getElementById('breakdown-commute-fill');
  const breakdownEnergyVal = document.getElementById('breakdown-energy-val');
  const breakdownEnergyFill = document.getElementById('breakdown-energy-fill');
  const breakdownDietVal = document.getElementById('breakdown-diet-val');
  const breakdownDietFill = document.getElementById('breakdown-diet-fill');

  // Insights
  const insightsDeck = document.getElementById('insights-deck');
  const aiEngineBadge = document.getElementById('ai-engine-badge');
  const interactiveSavingsBar = document.getElementById('interactive-savings-bar');
  const selectedActionsCount = document.getElementById('selected-actions-count');
  const selectedSavingsVal = document.getElementById('selected-savings-val');

  // --- Theme Controller ---
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const target = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', target);
    localStorage.setItem('theme', target);
    announceToSR(`Switched to ${target} mode`);
  });

  // --- Real-Time Slider Listeners ---
  Object.keys(sliders).forEach(key => {
    const item = sliders[key];
    item.input.addEventListener('input', (e) => {
      const val = e.target.value;
      item.val.textContent = `${val} ${item.unit}`;
      // Update ARIA value
      item.input.setAttribute('aria-valuenow', val);
    });
  });

  // --- Multi-step Wizard Navigation ---
  const tabList = ['commute-section', 'energy-section', 'lifestyle-section'];
  
  function updateWizardButtons() {
    const idx = tabList.indexOf(state.currentTab);
    
    // Manage Prev Button
    if (idx === 0) {
      prevBtn.style.display = 'none';
    } else {
      prevBtn.style.display = 'block';
    }

    // Manage Next & Submit Buttons
    if (idx === tabList.length - 1) {
      nextBtn.style.display = 'none';
      submitBtn.style.display = 'block';
    } else {
      nextBtn.style.display = 'block';
      submitBtn.style.display = 'none';
    }
  }

  function switchTab(tabId) {
    state.currentTab = tabId;
    
    // Tabs headers update
    tabs.forEach(btn => {
      const active = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    // fieldsets update
    fieldsets.forEach(pane => {
      pane.classList.toggle('active', pane.id === tabId);
    });

    updateWizardButtons();
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const tabId = e.currentTarget.getAttribute('data-tab');
      switchTab(tabId);
    });
  });

  nextBtn.addEventListener('click', () => {
    const idx = tabList.indexOf(state.currentTab);
    if (idx < tabList.length - 1) {
      switchTab(tabList[idx + 1]);
    }
  });

  prevBtn.addEventListener('click', () => {
    const idx = tabList.indexOf(state.currentTab);
    if (idx > 0) {
      switchTab(tabList[idx - 1]);
    }
  });

  // --- Dashboard Renderer ---
  const SVG_CIRCUMFERENCE = 502.65; // 2 * Math.PI * r(80)

  function updateDashboard(data) {
    const { footprint, insights, inputs } = data;
    
    if (inputs) {
      state.inputs = inputs;
    }
    state.originalTotal = footprint.total;
    state.currentTotal = footprint.total;
    state.breakdown = footprint.breakdown;
    state.treeEquivalents = footprint.treeEquivalents;
    state.insights = insights;
    state.completedInsights.clear();

    renderMetricDashboard();
    renderInsightsDeck();
    updateSavingsMetrics();
  }

  function renderMetricDashboard() {
    const totalTons = (state.currentTotal / 1000).toFixed(2);
    totalVal.textContent = totalTons;

    // 1. Carbon Threshold badge
    footprintBadge.className = 'carbon-badge';
    if (state.currentTotal <= 2000) {
      footprintBadge.textContent = 'Climate Target Met';
      footprintBadge.classList.add('green');
    } else if (state.currentTotal <= 5500) {
      footprintBadge.textContent = 'Moderate Footprint';
      footprintBadge.classList.add('yellow');
    } else {
      footprintBadge.textContent = 'High Impact Footprint';
      footprintBadge.classList.add('red');
    }

    // 2. Speedometer Needle/Track Update
    // Max scale of speedometer is 15,000 kg (15 tons)
    const percentage = Math.min(state.currentTotal / 15000, 1);
    const offset = SVG_CIRCUMFERENCE * (1 - percentage);
    gaugeCircle.style.strokeDashoffset = offset;
    
    // Dynamic color shifting for speedometer gauge based on emissions
    if (state.currentTotal <= 2000) {
      gaugeCircle.style.stroke = 'var(--primary)'; // Emerald
    } else if (state.currentTotal <= 5500) {
      gaugeCircle.style.stroke = 'var(--warning)'; // Amber
    } else {
      gaugeCircle.style.stroke = 'var(--danger)';  // Red
    }

    // 3. Offset and Target Stats
    const parisDiff = ((state.currentTotal - 2000) / 2000 * 100).toFixed(0);
    const prefix = parisDiff > 0 ? '+' : '';
    parisComp.textContent = `${prefix}${parisDiff}%`;
    parisComp.className = parisDiff > 0 ? 'comp-val text-danger' : 'comp-val text-success';
    if (parisDiff > 0) {
      parisComp.style.color = 'var(--danger)';
    } else {
      parisComp.style.color = 'var(--primary)';
    }
    
    // EPA tree seedlings grown for 10 years (approx 22kg/year each)
    const treeCount = Math.round(state.currentTotal / 22);
    treesVal.textContent = `${treeCount} Seedlings`;

    // 4. Breakdown chart
    const maxVal = Math.max(state.breakdown.commute, state.breakdown.energy, state.breakdown.diet, 1);
    
    breakdownCommuteVal.textContent = `${(state.breakdown.commute / 1000).toFixed(2)} t`;
    breakdownCommuteFill.style.width = `${(state.breakdown.commute / maxVal) * 100}%`;

    breakdownEnergyVal.textContent = `${(state.breakdown.energy / 1000).toFixed(2)} t`;
    breakdownEnergyFill.style.width = `${(state.breakdown.energy / maxVal) * 100}%`;

    breakdownDietVal.textContent = `${(state.breakdown.diet / 1000).toFixed(2)} t`;
    breakdownDietFill.style.width = `${(state.breakdown.diet / maxVal) * 100}%`;

    announceToSR(`Carbon footprint calculated: ${totalTons} tons of CO2. Target is 2.0 tons.`);
  }

  // --- Interactive AI Insights Deck ---
  function renderInsightsDeck() {
    insightsDeck.innerHTML = '';
    
    if (!state.insights || state.insights.length === 0) {
      insightsDeck.innerHTML = `
        <div class="insights-empty-state">
          <p>No recommendations generated. Check your connections.</p>
        </div>
      `;
      interactiveSavingsBar.style.display = 'none';
      return;
    }

    interactiveSavingsBar.style.display = 'flex';

    state.insights.forEach((insight, index) => {
      const card = document.createElement('div');
      card.className = 'insight-card';
      card.setAttribute('role', 'checkbox');
      card.setAttribute('aria-checked', 'false');
      card.setAttribute('tabindex', '0');
      card.dataset.index = index;

      card.innerHTML = `
        <div class="insight-checkbox" aria-hidden="true"></div>
        <div class="insight-info">
          <div class="insight-meta">
            <span class="insight-tag tag-${insight.category}">${insight.category}</span>
            <span class="insight-savings">-${insight.potentialSavingsKg} kg/yr</span>
          </div>
          <span class="insight-title">${insight.title}</span>
          <p class="insight-desc">${insight.description}</p>
        </div>
      `;

      // Click event
      card.addEventListener('click', () => toggleInsight(index, card));

      // Keypress (Enter or Space) event for accessibility
      card.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          toggleInsight(index, card);
        }
      });

      insightsDeck.appendChild(card);
    });
  }

  function toggleInsight(index, cardEl) {
    const isCompleted = state.completedInsights.has(index);
    const insight = state.insights[index];

    if (isCompleted) {
      state.completedInsights.delete(index);
      state.currentTotal += insight.potentialSavingsKg;
      cardEl.classList.remove('completed');
      cardEl.setAttribute('aria-checked', 'false');
      announceToSR(`Unchecked action: ${insight.title}. Estimated footprint increased.`);
    } else {
      state.completedInsights.add(index);
      state.currentTotal -= insight.potentialSavingsKg;
      cardEl.classList.add('completed');
      cardEl.setAttribute('aria-checked', 'true');
      announceToSR(`Completed action: ${insight.title}. Estimated footprint reduced by ${insight.potentialSavingsKg} kg.`);
    }

    renderMetricDashboard();
    updateSavingsMetrics();
  }

  function updateSavingsMetrics() {
    const count = state.completedInsights.size;
    selectedActionsCount.textContent = count;
    
    let totalSavings = 0;
    state.completedInsights.forEach(idx => {
      totalSavings += state.insights[idx].potentialSavingsKg;
    });

    selectedSavingsVal.textContent = `${totalSavings} kg CO2e`;
  }

  // --- Accessibility Announcer ---
  function announceToSR(message) {
    srAnnouncer.textContent = message;
    // Clear after timeout to support duplicate announcements
    setTimeout(() => {
      if (srAnnouncer.textContent === message) {
        srAnnouncer.textContent = '';
      }
    }, 4000);
  }

  // --- Form submission handler ---
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Collect data
    const formData = new FormData(form);
    const payload = {
      dailyDistanceKm: Number(formData.get('dailyDistanceKm')),
      vehicleType: formData.get('vehicleType'),
      monthlyElectricityKwh: Number(formData.get('monthlyElectricityKwh')),
      monthlyGasKwh: Number(formData.get('monthlyGasKwh')),
      hasSolar: formData.get('hasSolar') === 'on',
      dietType: formData.get('dietType'),
      highFoodWaste: formData.get('highFoodWaste') === 'on'
    };

    // Toggle button loader
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = 'Calculating Carbon Footprint...';
    submitBtn.disabled = true;

    try {
      const response = await fetch('/api/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.errors ? result.errors.join(', ') : 'Server Error');
      }

      // Render Dashboard
      updateDashboard(result.data);

    } catch (err) {
      alert(`Calculation Failed: ${err.message}`);
      console.error(err);
    } finally {
      submitBtn.textContent = originalBtnText;
      submitBtn.disabled = false;
    }
  });

  // --- Initial Startup Configuration ---
  async function initializeApp() {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        state.config = await res.json();
      }
    } catch (err) {
      console.warn('Could not connect to config API, running in offline/default mode.', err);
    } finally {
      aiEngineBadge.textContent = state.config.geminiEnabled ? 'Gemini 2.5 Active' : 'Local Heuristics';
      aiEngineBadge.className = state.config.geminiEnabled ? 'engine-badge active' : 'engine-badge';
      if (state.config.geminiEnabled) {
        aiEngineBadge.style.backgroundColor = 'rgba(16, 185, 129, 0.15)';
        aiEngineBadge.style.color = 'var(--primary)';
        aiEngineBadge.style.borderColor = 'rgba(16, 185, 129, 0.3)';
      }
    }
    
    // Trigger default calculations for initial screen metrics
    const initialInputs = {
      dailyDistanceKm: 30,
      vehicleType: 'petrol_car',
      monthlyElectricityKwh: 350,
      monthlyGasKwh: 200,
      hasSolar: false,
      dietType: 'medium_meat',
      highFoodWaste: false
    };

    try {
      const response = await fetch('/api/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(initialInputs)
      });
      const result = await response.json();
      if (response.ok && result.success) {
        updateDashboard(result.data);
      } else {
        throw new Error(result.errors ? result.errors.join(', ') : 'Initial calculation failed.');
      }
    } catch (err) {
      console.error('Initial dashboard setup failed, using local placeholders:', err);
      // Hard fallback calculations in case backend is completely offline
      const commuteVal = Math.round(30 * 365 * 0.180);
      const energyVal = Math.round((350 * 12 * 0.400) + (200 * 12 * 0.185));
      const dietVal = Math.round(5.6 * 365);
      const totalVal = commuteVal + energyVal + dietVal;

      updateDashboard({
        inputs: initialInputs,
        footprint: {
          total: totalVal,
          breakdown: { commute: commuteVal, energy: energyVal, diet: dietVal },
          treeEquivalents: Math.round(totalVal / 22),
          comparisons: {
            globalAverage: 4700,
            nationalAverage: 15000,
            parisTarget: 2000
          }
        },
        insights: [
          {
            category: 'commute',
            title: 'Transition to an Electric Vehicle (EV)',
            description: 'Switching from petrol to an EV reduces your travel emissions by roughly 75% on average.',
            potentialSavingsKg: Math.round(commuteVal * 0.75)
          },
          {
            category: 'energy',
            title: 'Install Residential Solar Panels',
            description: 'Active solar array generation offset will shave 40% off grid electric footprint.',
            potentialSavingsKg: Math.round((350 * 12 * 0.400) * 0.40)
          },
          {
            category: 'diet',
            title: 'Adopt a Vegetarian Diet',
            description: 'Switching from Medium Meat consumption to fully vegetarian decreases food footprint by 32%.',
            potentialSavingsKg: Math.round(365 * (5.6 - 3.8))
          },
          {
            category: 'energy',
            title: 'Optimize Home Heating and Cooling',
            description: 'Upgrading to smart appliances and setting thermostats 1°C lower saves ~12% on household bills.',
            potentialSavingsKg: Math.round((energyVal) * 0.12)
          }
        ]
      });
    }
  }

  // --- Export PDF Summary Report ---
  function generatePDFReport() {
    if (downloadReportBtn) {
      downloadReportBtn.disabled = true;
      downloadReportBtn.textContent = 'Generating PDF Audit Report...';
    }
    
    // Wrap in a short timeout to let the browser repaint the button state before blocking the main thread
    setTimeout(() => {
      try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        
        const inputs = state.inputs || {
          dailyDistanceKm: 30,
          vehicleType: 'petrol_car',
          monthlyElectricityKwh: 350,
          monthlyGasKwh: 200,
          hasSolar: false,
          dietType: 'medium_meat',
          highFoodWaste: false
        };

        // Header Banner
        doc.setFillColor(16, 185, 129); // Primary Emerald Green
        doc.rect(0, 0, 210, 32, 'F');
        
        doc.setTextColor(255, 255, 255);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(22);
        doc.text("CarbonTrack AI", 15, 18);
        
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(10);
        doc.text("Personal Carbon Footprint Audit Summary Report", 15, 25);
        
        doc.setFontSize(9);
        doc.text(`Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 145, 18);

        // Section 1: Dashboard Metrics Card
        doc.setFillColor(243, 244, 246);
        doc.rect(15, 38, 180, 32, 'F');

        doc.setTextColor(15, 23, 42); // Dark slate
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.text("CURRENT NET CARBON FOOTPRINT SCORE", 20, 45);

        doc.setFontSize(20);
        doc.setTextColor(99, 102, 241); // Accent Indigo
        doc.text(`${(state.currentTotal / 1000).toFixed(2)} Metric Tons CO2e/yr`, 20, 58);

        doc.setTextColor(107, 114, 128); // Grey
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(9);
        const diff = ((state.currentTotal - 2000) / 2000 * 100).toFixed(0);
        const sign = diff > 0 ? '+' : '';
        doc.text(`Vs. Paris 1.5°C Climate Goal (2.0t): ${sign}${diff}%`, 122, 45);
        doc.text(`Seedling Absorption Offset: ${Math.round(state.currentTotal / 22)} trees/yr`, 122, 51);
        doc.text(`Baseline Footprint before tips: ${(state.originalTotal / 1000).toFixed(2)} t/yr`, 122, 57);

        // Section 2: Footprint Category Breakdown Table
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text("1. Footprint Category Breakdown", 15, 78);
        doc.setDrawColor(229, 231, 235);
        doc.line(15, 80, 195, 80);

        doc.setFontSize(9.5);
        doc.text("Category Module", 20, 86);
        doc.text("Emissions (Tons CO2e/yr)", 95, 86);
        doc.text("Relative Impact Share", 145, 86);
        doc.line(15, 88, 195, 88);

        doc.setFont("Helvetica", "normal");
        const categories = [
          { name: "Transportation & Commute", val: state.breakdown.commute },
          { name: "Home Energy Utilities", val: state.breakdown.energy },
          { name: "Diet & Lifestyle Choices", val: state.breakdown.diet }
        ];
        let breakdownY = 94;
        const totalCalc = (state.breakdown.commute + state.breakdown.energy + state.breakdown.diet) || 1;
        categories.forEach(cat => {
          const share = ((cat.val / totalCalc) * 100).toFixed(1);
          doc.text(cat.name, 20, breakdownY);
          doc.text(`${(cat.val / 1000).toFixed(2)} t`, 95, breakdownY);
          doc.text(`${share}%`, 145, breakdownY);
          breakdownY += 6.5;
        });
        doc.line(15, breakdownY - 2, 195, breakdownY - 2);

        // Section 3: Reported Habits Profile
        const profileY = breakdownY + 6;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text("2. Reported Habits Profile", 15, profileY);
        doc.line(15, profileY + 2, 195, profileY + 2);

        doc.setFontSize(9.5);
        doc.text("Habit Variable", 20, profileY + 8);
        doc.text("Inputted Value detail", 95, profileY + 8);
        doc.line(15, profileY + 10, 195, profileY + 10);

        doc.setFont("Helvetica", "normal");
        const vehicleName = inputs.vehicleType.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
        const dietName = inputs.dietType.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
        const habits = [
          { name: "Daily Travel Distance", val: `${inputs.dailyDistanceKm} km (${vehicleName})` },
          { name: "Monthly Grid Power", val: `${inputs.monthlyElectricityKwh} kWh (Solar Panel Array: ${inputs.hasSolar ? 'Active (40% offset)' : 'None'})` },
          { name: "Monthly Gas Heating", val: `${inputs.monthlyGasKwh} kWh` },
          { name: "Dietary Strategy", val: `${dietName} (High Food Waste Habits: ${inputs.highFoodWaste ? 'Yes' : 'No'})` }
        ];

        let habitY = profileY + 15;
        habits.forEach(h => {
          doc.text(h.name, 20, habitY);
          doc.text(h.val, 95, habitY);
          habitY += 6.5;
        });
        doc.line(15, habitY - 2, 195, habitY - 2);

        // Section 4: AI Insights & Commitments
        let currentY = habitY + 6;
        if (currentY > 215) {
          doc.addPage();
          currentY = 20;
        }
        
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text("3. Actionable AI Recommendations & Status", 15, currentY);
        doc.line(15, currentY + 2, 195, currentY + 2);

        let insightY = currentY + 9;
        state.insights.forEach((ins, index) => {
          if (insightY > 255) {
            doc.addPage();
            insightY = 20;
          }
          
          const isDone = state.completedInsights.has(index);
          const statusText = isDone ? "[X] committed / Completed" : "[ ] recommended";
          const statusColor = isDone ? [16, 185, 129] : [107, 114, 128]; // Green vs Grey

          doc.setFont("Helvetica", "bold");
          doc.setFontSize(10);
          doc.setTextColor(15, 23, 42);
          doc.text(`${index + 1}. ${ins.title}`, 20, insightY);
          
          // Print Status
          doc.setTextColor(...statusColor);
          doc.setFontSize(8.5);
          doc.text(statusText, 142, insightY);
          doc.setTextColor(16, 185, 129);
          doc.text(`-${ins.potentialSavingsKg} kg CO2e/yr`, 142, insightY + 3.5);

          doc.setFont("Helvetica", "normal");
          doc.setTextColor(107, 114, 128);
          doc.setFontSize(8.5);
          
          const splitDesc = doc.splitTextToSize(ins.description, 115);
          doc.text(splitDesc, 20, insightY + 4.5);
          
          insightY += 7.5 + (splitDesc.length * 3.8);
        });

        // Page numbers & Footer helper
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          doc.setPage(i);
          doc.setDrawColor(229, 231, 235);
          doc.line(15, 280, 195, 280);
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(156, 163, 175);
          doc.text("CarbonTrack AI Calculator \u2022 Verified by DEFRA/EPA 2026 guidelines", 15, 285);
          doc.text(`Page ${i} of ${totalPages}`, 182, 285);
        }

        doc.save("CarbonTrackAI_Footprint_Report.pdf");
      } catch (err) {
        console.error("PDF Summary Report generation failed:", err);
        alert("Failed to compile and download PDF Summary Report. Please try again.");
      } finally {
        if (downloadReportBtn) {
          downloadReportBtn.disabled = false;
          downloadReportBtn.innerHTML = `
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download Summary Report
          `;
        }
      }
    }, 50);
  }

  if (downloadReportBtn) {
    downloadReportBtn.addEventListener('click', generatePDFReport);
  }

  initializeApp();
});
