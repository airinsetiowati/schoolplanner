const fs = require('fs');

let c = fs.readFileSync('C:\\schoolplanner\\pages\\guru\\dashboard.html', 'utf8');

// The span element we want to remove
const spanToRemove = '<span>Senin, 10 Maret 2025 • TA 2024/2025 Genap</span>';

console.log('Before - TA exists:', c.includes('TA 2024/2025 Genap'));
console.log('Span in content:', c.includes(spanToRemove));

// Remove the span
c = c.replace(spanToRemove, '');

console.log('After - TA exists:', c.includes('TA 2024/2025 Genap'));

// Also remove the "Tahun Ajaran 2024/2025 Semester Genap" line
const tahunReplace = 'Tahun Ajaran 2024/2025 Semester Genap';
c = c.replace(tahunReplace, '');

console.log('After tahun - TA exists:', c.includes('TA 2024/2025 Genap'));

// Also remove "Kurikulum Merdeka Terintegrasi"
const kurikulumReplace = 'Kurikulum Merdeka Terintegrasi';
c = c.replace(kurikulumReplace, '');

console.log('After kurikulum - TA exists:', c.includes('TA 2024/2025 Genap'));

fs.writeFileSync('C:\\schoolplanner\\pages\\guru\\dashboard.html', c);
console.log('File updated');