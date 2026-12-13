import { jsPDF } from 'jspdf';
import { PortfolioData, ResumeCredit } from '../types/portfolio';

export function downloadResumePdf(data: PortfolioData): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const contentWidth = pageWidth - marginX * 2;
  let y = 46;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 46) {
      doc.addPage();
      y = 46;
    }
  };

  // Header centered (matching Hyunjeong Roh's attached 1-page resume)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(20, 20, 19);
  doc.text(data.name.toUpperCase(), pageWidth / 2, y, { align: 'center' });

  y += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(55, 55, 53);
  doc.text(data.discipline, pageWidth / 2, y, { align: 'center' });

  if (data.showPublicContactInfo) {
    y += 13;
    doc.setFontSize(9);
    const contactLine = [data.contactEmail, data.contactPhone, data.contactLocation]
      .filter(Boolean)
      .join('  |  ');
    doc.text(contactLine, pageWidth / 2, y, { align: 'center' });
  }

  y += 18;

  const drawSectionHeading = (title: string) => {
    checkPageBreak(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(20, 20, 19);
    doc.text(title.toUpperCase(), marginX, y);
    y += 4;
    doc.setDrawColor(214, 211, 209);
    doc.setLineWidth(0.5);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 13;
  };

  const showYears = Boolean(data.showResumeYears);

  const renderCredits = (heading: string, credits: ResumeCredit[]) => {
    if (!credits.length) return;
    drawSectionHeading(heading);

    credits.forEach((credit) => {
      checkPageBreak(28);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(20, 20, 19);
      const prodTitleLines = doc.splitTextToSize(credit.production, 155);
      doc.text(prodTitleLines, marginX, y);

      let prodTotalLines = prodTitleLines.length;
      if (credit.playwright) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(87, 83, 78);
        const pwLines = doc.splitTextToSize(credit.playwright, 155);
        doc.text(pwLines, marginX, y + prodTitleLines.length * 10.5);
        prodTotalLines += pwLines.length;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(20, 20, 19);
      const roleLines = doc.splitTextToSize(credit.role, 180);
      doc.text(roleLines, marginX + 165, y);

      let roleTotalLines = roleLines.length;
      if (credit.director) {
        doc.setFontSize(8);
        doc.setTextColor(87, 83, 78);
        const dirLines = doc.splitTextToSize(credit.director, 180);
        doc.text(dirLines, marginX + 165, y + roleLines.length * 10.5);
        roleTotalLines += dirLines.length;
      }

      doc.setFontSize(9);
      doc.setTextColor(20, 20, 19);
      const companyText =
        showYears && credit.year && !credit.company.includes(`(${credit.year})`)
          ? `${credit.company} (${credit.year})`
          : credit.company;
      const companyLines = doc.splitTextToSize(companyText, 155);
      doc.text(companyLines, marginX + 355, y);

      const maxLines = Math.max(prodTotalLines, roleTotalLines, companyLines.length);
      y += maxLines * 11 + 4;
    });
    y += 5;
  };

  renderCredits('Directing', data.directingCredits);
  renderCredits('Associate & Assistant Directing', data.assistantCredits);
  renderCredits('Selected Devised Work', data.devisedCredits);
  renderCredits('Selected Theatre Credits', data.otherTheatreCredits);

  checkPageBreak(18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(87, 83, 78);
  doc.text('* World premiere (all sections above)', pageWidth - marginX, y, { align: 'right' });
  y += 14;

  // Education & Training
  drawSectionHeading('Education & Training');
  data.education.forEach((edu) => {
    checkPageBreak(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(20, 20, 19);
    doc.text(edu.institution, marginX, y);

    doc.setFont('helvetica', 'normal');
    const degText = edu.year ? `${edu.degree}, ${edu.year}` : edu.degree;
    doc.text(degText, marginX + 165, y);
    y += 12;

    if (edu.details) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(68, 64, 60);
      doc.text(edu.details, marginX + 165, y);
      y += 13;
    }
  });

  y += 2;
  data.training.forEach((trn) => {
    const instLines = doc.splitTextToSize(trn.instructor, contentWidth - 165);
    checkPageBreak(instLines.length * 12 + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(20, 20, 19);
    doc.text(trn.program, marginX, y);
    doc.setTextColor(68, 64, 60);
    doc.text(instLines, marginX + 165, y);
    y += Math.max(1, instLines.length) * 12 + 2;
  });

  y += 8;
  drawSectionHeading('Skills');
  const colWidth = contentWidth / 3;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(41, 37, 36);
  for (let i = 0; i < data.skills.length; i += 3) {
    checkPageBreak(14);
    for (let c = 0; c < 3; c++) {
      const skill = data.skills[i + c];
      if (skill) {
        doc.text(skill, marginX + c * colWidth, y);
      }
    }
    y += 12.5;
  }

  const safeFileName = `${data.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_resume.pdf`;
  doc.save(safeFileName);
}
