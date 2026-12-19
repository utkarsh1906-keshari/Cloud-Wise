import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateTime } from './format.js';

function pdfINR(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return '-';
  return `INR ${val.toLocaleString('en-IN', {
    minimumFractionDigits: Math.abs(val - Math.round(val)) >= 0.01 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Bonus feature: Generates a structured, print-clean PDF scenario report
 * directly in the browser using jsPDF + jspdf-autotable.
 */
export function exportScenarioPdf(result, meta = {}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const title = meta.name || 'CloudWise Infrastructure Advisory Report';
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(9, 9, 11);
  doc.rect(0, 0, pageWidth, 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('CloudWise', 40, 32);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(212, 212, 216);
  doc.text('ABES Cloud Rate Card  ·  Deterministic Cost & Elasticity Report', 40, 48);

  if (meta.id) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Scenario ID: ${meta.id}`, pageWidth - 40, 34, { align: 'right' });
  }
  doc.text(`Generated: ${formatDateTime(result.evaluatedAt)}`, pageWidth - 40, 48, {
    align: 'right',
  });

  let y = 92;
  doc.setTextColor(9, 9, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, 40, y);
  y += 16;

  if (meta.description) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(82, 82, 91);
    doc.text(meta.description, 40, y, { maxWidth: pageWidth - 80 });
    y += 18;
  }

  // Recommendation summary box
  y += 4;
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(153, 246, 228);
  doc.roundedRect(40, y, pageWidth - 80, 74, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 118, 110);
  doc.text('RECOMMENDED ARCHITECTURE', 54, y + 20);

  doc.setTextColor(9, 9, 11);
  doc.setFontSize(15);
  doc.text(
    `${result.recommendation.serviceModel}  ·  ${result.recommendation.deploymentModel} Cloud`,
    54,
    y + 42
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 82, 91);
  doc.text(
    `Rules matched: ${result.recommendation.serviceRule.id} (${result.recommendation.serviceRule.title}) & ${result.recommendation.deploymentRule.id} (${result.recommendation.deploymentRule.title})`,
    54,
    y + 59
  );
  y += 94;

  // Workload Inputs table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(9, 9, 11);
  doc.text('1. Workload Configuration & Traffic Summary', 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    headStyles: { fillColor: [244, 244, 245], textColor: [9, 9, 11], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [39, 39, 42] },
    head: [['Parameter', 'Value', 'Parameter', 'Value']],
    body: [
      [
        'Active Users',
        result.workload.users.toLocaleString('en-IN'),
        'Peak RPS',
        `${result.trafficStats.peakRps} req/s (${String(result.trafficStats.peakHour).padStart(2, '0')}:00)`,
      ],
      [
        'Storage',
        `${result.workload.storageGb.toLocaleString('en-IN')} GB`,
        'Average RPS',
        `${result.trafficStats.avgRps} req/s`,
      ],
      [
        'Data Transfer Out',
        `${result.workload.dataOutGb.toLocaleString('en-IN')} GB`,
        'Peak-to-Avg Ratio',
        `${result.trafficStats.peakToAverageRatio}x`,
      ],
      [
        'OS-level Control',
        result.workload.osControlRequired ? 'Required (Yes)' : 'Not Required (No)',
        'Data on Campus',
        result.workload.dataOnCampus ? 'Must stay on campus' : 'No residency lock',
      ],
    ],
  });

  y = doc.lastAutoTable.finalY + 22;

  // Cost comparison table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(9, 9, 11);
  doc.text('2. Monthly Cost Comparison (30-day month)', 40, y);
  y += 8;

  const costRows = [
    ...result.costs.options.map((o) => [
      o.label + (o.id === result.costs.cheapestOptionId ? ' *' : ''),
      o.selectedVariant,
      pdfINR(o.computeCost),
      pdfINR(o.storageCost),
      pdfINR(o.transferCost),
      pdfINR(o.totalCost),
    ]),
    [
      'Mixed IaaS (Bonus)',
      result.costs.mixedPlan.selectedVariant,
      pdfINR(result.costs.mixedPlan.computeCost),
      pdfINR(result.costs.mixedPlan.storageCost),
      pdfINR(result.costs.mixedPlan.transferCost),
      pdfINR(result.costs.mixedPlan.totalCost),
    ],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    headStyles: { fillColor: [244, 244, 245], textColor: [9, 9, 11], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [39, 39, 42] },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
    head: [['Option', 'Sizing / Variant', 'Compute', 'Storage', 'Transfer', 'Total / mo']],
    body: costRows,
  });

  y = doc.lastAutoTable.finalY + 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(113, 113, 122);
  doc.text('* Lowest monthly total among the 5 core ABES Cloud rate card options.', 40, y);
  y += 22;

  // Elasticity summary
  const sim = result.elasticity.primary;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(9, 9, 11);
  doc.text(`3. Elasticity Simulation Summary (${sim.optionLabel})`, 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    theme: 'grid',
    headStyles: { fillColor: [244, 244, 245], textColor: [9, 9, 11], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [39, 39, 42] },
    head: [['Metric', 'Value', 'System Parameter', 'Value']],
    body: [
      ['Peak Instances', `${sim.peakInstances}`, 'Target Utilisation', '70%'],
      ['Over-Provisioning Waste', `${sim.overProvisioningWastePct}%`, 'Minimum Instances', '1 / hour'],
      ['Money Saved by Scaling', `${pdfINR(sim.moneySavedByScaling)}/mo`, 'Scale-Up Delay', '1 hour'],
      ['SLA Breach Hours', `${sim.slaBreachCount} hour(s)`, 'Effective Cap / Inst', `${sim.effectiveCapacityPerInstanceRps} req/s`],
    ],
  });

  y = doc.lastAutoTable.finalY + 20;

  if (sim.slaBreachHours.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(185, 28, 28);
    doc.text('SLA Breach Hours (caused by 1-hour scale-up delay)', 40, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      theme: 'grid',
      headStyles: { fillColor: [254, 242, 242], textColor: [185, 28, 28], fontSize: 8 },
      bodyStyles: { fontSize: 7.8, textColor: [39, 39, 42] },
      head: [['Hour', 'Traffic (req/s)', 'Needed', 'Active', 'Shortfall', 'Capacity Deficit']],
      body: sim.slaBreachHours.map((b) => [
        b.hourLabel,
        String(b.rps),
        String(b.requiredInstances),
        String(b.actualInstances),
        `-${b.shortfallInstances} inst`,
        `${b.deficitRps} req/s`,
      ]),
    });
    y = doc.lastAutoTable.finalY + 20;
  }

  // Break-even note
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(9, 9, 11);
  doc.text('4. On-Premise Break-Even Analysis', 40, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(82, 82, 91);
  doc.text(result.costs.breakEven.summary, 40, y, { maxWidth: pageWidth - 80 });

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(161, 161, 170);
  doc.text(
    'CloudWise · Fundamental Cloud Computing (25VA302) · ABES Cloud fictional rate card (all costs simulated)',
    pageWidth / 2,
    pageHeight - 24,
    { align: 'center' }
  );

  const safeFile = (meta.name || 'cloudwise-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  doc.save(`${safeFile || 'cloudwise-report'}.pdf`);
}
