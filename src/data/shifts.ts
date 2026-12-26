import type { Bucket, EraSpec, ShiftEntry } from '../types/sim';

export function getEraSpec(year: number): EraSpec {
  if (year <= 2018) {
    return {
      era: 'CBSE Offline/CBT',
      maxMarks: 360,
      mcqPerSubj: 30,
      numOffered: 0,
      numAttempt: 0,
      mcqPos: 4,
      mcqNeg: 1,
      numPos: 4,
      numNeg: 0,
    };
  }
  if (year === 2019) {
    return {
      era: 'NTA CBT Debut',
      maxMarks: 360,
      mcqPerSubj: 30,
      numOffered: 0,
      numAttempt: 0,
      mcqPos: 4,
      mcqNeg: 1,
      numPos: 4,
      numNeg: 0,
    };
  }
  if (year === 2020) {
    return {
      era: 'COVID Decimal',
      maxMarks: 300,
      mcqPerSubj: 20,
      numOffered: 5,
      numAttempt: 5,
      mcqPos: 4,
      mcqNeg: 1,
      numPos: 4,
      numNeg: 0,
    };
  }
  if (year === 2021) {
    return {
      era: '4-Session Peak',
      maxMarks: 300,
      mcqPerSubj: 20,
      numOffered: 10,
      numAttempt: 5,
      mcqPos: 4,
      mcqNeg: 1,
      numPos: 4,
      numNeg: 0,
    };
  }
  if (year <= 2024) {
    return {
      era: 'Choice + Penalty',
      maxMarks: 300,
      mcqPerSubj: 20,
      numOffered: 10,
      numAttempt: 5,
      mcqPos: 4,
      mcqNeg: 1,
      numPos: 4,
      numNeg: 1,
    };
  }
  return {
    era: 'Compulsory 75',
    maxMarks: 300,
    mcqPerSubj: 20,
    numOffered: 5,
    numAttempt: 5,
    mcqPos: 4,
    mcqNeg: 1,
    numPos: 4,
    numNeg: 1,
  };
}

type RawRow = [string, string, number, number, number, number, string?];

export function buildShiftArchive(): ShiftEntry[] {
  const raw: ShiftEntry[] = [];
  const add = (
    year: number,
    session: string,
    label: string,
    m99: number,
    diffP: number,
    diffC: number,
    diffM: number,
    tag = '',
  ): void => {
    const spec = getEraSpec(year);
    const id = `${year}-${label.replace(/[^A-Za-z0-9]/g, '')}`;
    const scale = spec.maxMarks === 360 ? 1.2 : 1.0;
    const m999 = Math.min(spec.maxMarks - 8, Math.round(m99 + 55 * scale));
    const m95 = Math.max(45, Math.round(m99 - 52 * scale));
    const m90 = Math.max(30, Math.round(m99 - 80 * scale));
    const bucket: Bucket = m99 / scale <= 165 ? 'BRUTAL' : m99 / scale >= 198 ? 'EASY' : 'MODERATE';
    raw.push({
      id,
      year,
      session,
      label: `${year} ${label}`,
      shortLabel: `${label} '${String(year).slice(2)}`,
      ...spec,
      m99,
      m999,
      m95,
      m90,
      diffP,
      diffC,
      diffM,
      bucket,
      tag,
    });
  };

  // 2026 (19 Shifts — Tool-Verified Post-Result Anchors)
  add(2026, 'Jan', '21 Jan S1', 158, 0.56, 0.48, 0.72, 'Moderate-Tough');
  add(2026, 'Jan', '21 Jan S2', 174, 0.46, 0.44, 0.68);
  add(2026, 'Jan', '22 Jan S1', 186, 0.38, 0.40, 0.62, 'Score-Friendly Jan');
  add(2026, 'Jan', '22 Jan S2', 153, 0.60, 0.52, 0.76, 'High-Pressure Slot');
  add(2026, 'Jan', '23 Jan S1', 166, 0.52, 0.48, 0.70);
  add(2026, 'Jan', '23 Jan S2', 148, 0.62, 0.54, 0.82, 'Toughest Jan 2026');
  add(2026, 'Jan', '24 Jan S1', 178, 0.44, 0.42, 0.66, 'Balanced Benchmark');
  add(2026, 'Jan', '24 Jan S2', 174, 0.47, 0.44, 0.67);
  add(2026, 'Jan', '28 Jan S1', 170, 0.48, 0.46, 0.70);
  add(2026, 'Jan', '28 Jan S2', 188, 0.38, 0.40, 0.64);
  add(2026, 'Apr', '02 Apr S1', 175, 0.46, 0.44, 0.68);
  add(2026, 'Apr', '02 Apr S2', 165, 0.53, 0.48, 0.72);
  add(2026, 'Apr', '04 Apr S1', 175, 0.45, 0.45, 0.68);
  add(2026, 'Apr', '04 Apr S2', 174, 0.47, 0.45, 0.68);
  add(2026, 'Apr', '05 Apr S1', 190, 0.36, 0.38, 0.60, 'Score-Friendly Apr');
  add(2026, 'Apr', '05 Apr S2', 175, 0.46, 0.44, 0.67);
  add(2026, 'Apr', '06 Apr S1', 162, 0.56, 0.50, 0.75, 'Toughest Apr 2026');
  add(2026, 'Apr', '06 Apr S2', 185, 0.39, 0.41, 0.64);
  add(2026, 'Apr', '08 Apr S2', 177, 0.45, 0.43, 0.67);

  // 2025 (19 Shifts — Tool-Verified Post-Result Anchors)
  add(2025, 'Jan', '22 Jan S1', 158, 0.58, 0.49, 0.72, 'Tough Opening');
  add(2025, 'Jan', '22 Jan S2', 186, 0.40, 0.40, 0.64);
  add(2025, 'Jan', '23 Jan S1', 178, 0.45, 0.42, 0.66);
  add(2025, 'Jan', '23 Jan S2', 188, 0.39, 0.39, 0.63);
  add(2025, 'Jan', '24 Jan S1', 183, 0.42, 0.41, 0.65);
  add(2025, 'Jan', '24 Jan S2', 200, 0.33, 0.35, 0.58, 'Easiest Jan 2025');
  add(2025, 'Jan', '28 Jan S1', 148, 0.66, 0.53, 0.78, 'Toughest 2025');
  add(2025, 'Jan', '28 Jan S2', 170, 0.50, 0.46, 0.70);
  add(2025, 'Jan', '29 Jan S1', 174, 0.48, 0.44, 0.68);
  add(2025, 'Jan', '29 Jan S2', 176, 0.46, 0.43, 0.67);
  add(2025, 'Apr', '02 Apr S1', 173, 0.48, 0.45, 0.68);
  add(2025, 'Apr', '02 Apr S2', 203, 0.32, 0.34, 0.56, 'Easiest 2025');
  add(2025, 'Apr', '03 Apr S1', 174, 0.47, 0.44, 0.68);
  add(2025, 'Apr', '03 Apr S2', 201, 0.33, 0.35, 0.57, 'High-Scoring Apr');
  add(2025, 'Apr', '04 Apr S1', 175, 0.46, 0.44, 0.67);
  add(2025, 'Apr', '04 Apr S2', 177, 0.45, 0.43, 0.66);
  add(2025, 'Apr', '07 Apr S1', 180, 0.43, 0.42, 0.65);
  add(2025, 'Apr', '07 Apr S2', 184, 0.41, 0.40, 0.64);
  add(2025, 'Apr', '08 Apr S2', 185, 0.40, 0.40, 0.63);

  // 2024 (20 Shifts)
  const y2024: RawRow[] = [
    ['Jan', '27 Jan S1', 236, 0.24, 0.26, 0.46, 'Infamous Outlier'],
    ['Jan', '27 Jan S2', 211, 0.30, 0.32, 0.55],
    ['Jan', '29 Jan S1', 209, 0.31, 0.33, 0.56],
    ['Jan', '29 Jan S2', 202, 0.34, 0.35, 0.58],
    ['Jan', '30 Jan S1', 194, 0.37, 0.38, 0.62],
    ['Jan', '30 Jan S2', 187, 0.40, 0.40, 0.65],
    ['Jan', '31 Jan S1', 172, 0.46, 0.45, 0.71],
    ['Jan', '31 Jan S2', 156, 0.55, 0.50, 0.78, 'Toughest Jan 2024'],
    ['Jan', '01 Feb S1', 164, 0.51, 0.48, 0.74],
    ['Jan', '01 Feb S2', 168, 0.49, 0.47, 0.72],
    ['Apr', '04 Apr S1', 196, 0.37, 0.38, 0.62],
    ['Apr', '04 Apr S2', 198, 0.36, 0.37, 0.61],
    ['Apr', '05 Apr S1', 205, 0.33, 0.35, 0.59],
    ['Apr', '05 Apr S2', 208, 0.32, 0.34, 0.58],
    ['Apr', '06 Apr S1', 215, 0.29, 0.32, 0.55, 'Easiest Apr 2024'],
    ['Apr', '06 Apr S2', 195, 0.38, 0.39, 0.63],
    ['Apr', '08 Apr S1', 193, 0.39, 0.40, 0.64],
    ['Apr', '08 Apr S2', 188, 0.41, 0.42, 0.67],
    ['Apr', '09 Apr S1', 186, 0.43, 0.43, 0.69, 'Toughest Apr 2024'],
    ['Apr', '09 Apr S2', 191, 0.40, 0.41, 0.66],
  ];
  y2024.forEach((x) => add(2024, ...x));

  // 2023 (24 Shifts)
  const y2023: RawRow[] = [
    ['Jan', '24 Jan S1', 190, 0.36, 0.38, 0.66],
    ['Jan', '24 Jan S2', 195, 0.34, 0.37, 0.64],
    ['Jan', '25 Jan S1', 180, 0.40, 0.42, 0.69],
    ['Jan', '25 Jan S2', 165, 0.48, 0.48, 0.75, 'Tough Jan 2023'],
    ['Jan', '29 Jan S1', 180, 0.41, 0.42, 0.69],
    ['Jan', '29 Jan S2', 170, 0.46, 0.46, 0.73],
    ['Jan', '30 Jan S1', 174, 0.44, 0.44, 0.71],
    ['Jan', '30 Jan S2', 190, 0.36, 0.38, 0.65],
    ['Jan', '31 Jan S1', 179, 0.42, 0.43, 0.70],
    ['Jan', '31 Jan S2', 182, 0.40, 0.41, 0.68],
    ['Jan', '01 Feb S1', 175, 0.44, 0.44, 0.72],
    ['Jan', '01 Feb S2', 186, 0.38, 0.40, 0.67],
    ['Apr', '06 Apr S1', 194, 0.35, 0.38, 0.64],
    ['Apr', '06 Apr S2', 198, 0.34, 0.36, 0.63],
    ['Apr', '08 Apr S1', 188, 0.38, 0.40, 0.66],
    ['Apr', '08 Apr S2', 182, 0.41, 0.42, 0.68],
    ['Apr', '10 Apr S1', 185, 0.39, 0.41, 0.67],
    ['Apr', '10 Apr S2', 178, 0.43, 0.44, 0.70],
    ['Apr', '11 Apr S1', 184, 0.40, 0.41, 0.68],
    ['Apr', '11 Apr S2', 176, 0.44, 0.45, 0.72],
    ['Apr', '12 Apr S1', 172, 0.46, 0.46, 0.74],
    ['Apr', '13 Apr S1', 186, 0.39, 0.40, 0.67],
    ['Apr', '13 Apr S2', 192, 0.36, 0.38, 0.65],
    ['Apr', '15 Apr S1', 189, 0.38, 0.39, 0.66],
  ];
  y2023.forEach((x) => add(2023, ...x));

  // 2022 (22 Shifts)
  const y2022: RawRow[] = [
    ['Jun', '24 Jun S1', 182, 0.41, 0.42, 0.76],
    ['Jun', '24 Jun S2', 174, 0.45, 0.44, 0.79],
    ['Jun', '25 Jun S1', 178, 0.43, 0.43, 0.77],
    ['Jun', '25 Jun S2', 186, 0.39, 0.40, 0.74],
    ['Jun', '26 Jun S1', 170, 0.46, 0.45, 0.80],
    ['Jun', '26 Jun S2', 164, 0.49, 0.47, 0.82, 'Brutal Maths'],
    ['Jun', '27 Jun S1', 175, 0.44, 0.43, 0.78],
    ['Jun', '27 Jun S2', 180, 0.42, 0.42, 0.76],
    ['Jun', '28 Jun S1', 162, 0.50, 0.48, 0.83, 'Toughest Jun 22'],
    ['Jun', '28 Jun S2', 176, 0.44, 0.43, 0.77],
    ['Jun', '29 Jun S1', 184, 0.40, 0.41, 0.74],
    ['Jun', '29 Jun S2', 172, 0.45, 0.45, 0.79],
    ['Jul', '25 Jul S1', 185, 0.40, 0.41, 0.73],
    ['Jul', '25 Jul S2', 180, 0.42, 0.42, 0.75],
    ['Jul', '26 Jul S1', 176, 0.44, 0.44, 0.77],
    ['Jul', '26 Jul S2', 172, 0.46, 0.45, 0.78],
    ['Jul', '27 Jul S1', 188, 0.38, 0.39, 0.72],
    ['Jul', '27 Jul S2', 184, 0.40, 0.41, 0.74],
    ['Jul', '28 Jul S1', 168, 0.48, 0.47, 0.81],
    ['Jul', '28 Jul S2', 175, 0.44, 0.44, 0.77],
    ['Jul', '29 Jul S1', 182, 0.41, 0.42, 0.75],
    ['Jul', '29 Jul S2', 179, 0.43, 0.43, 0.76],
  ];
  y2022.forEach((x) => add(2022, ...x));

  // 2021 (26 Shifts)
  const y2021: RawRow[] = [
    ['Feb', '24 Feb S1', 194, 0.38, 0.38, 0.62],
    ['Feb', '24 Feb S2', 198, 0.36, 0.37, 0.60],
    ['Feb', '25 Feb S1', 188, 0.41, 0.40, 0.65],
    ['Feb', '25 Feb S2', 192, 0.39, 0.39, 0.63],
    ['Feb', '26 Feb S1', 184, 0.43, 0.42, 0.66],
    ['Feb', '26 Feb S2', 202, 0.35, 0.35, 0.58],
    ['Mar', '16 Mar S1', 196, 0.38, 0.38, 0.61],
    ['Mar', '16 Mar S2', 190, 0.40, 0.40, 0.64],
    ['Mar', '17 Mar S1', 186, 0.42, 0.41, 0.66],
    ['Mar', '17 Mar S2', 195, 0.38, 0.38, 0.62],
    ['Mar', '18 Mar S1', 214, 0.31, 0.32, 0.54, 'High-Scoring Mar'],
    ['Mar', '18 Mar S2', 192, 0.40, 0.39, 0.63],
    ['Jul', '20 Jul S1', 188, 0.42, 0.41, 0.66],
    ['Jul', '20 Jul S2', 192, 0.40, 0.39, 0.64],
    ['Jul', '22 Jul S2', 184, 0.44, 0.42, 0.68],
    ['Jul', '25 Jul S1', 196, 0.38, 0.38, 0.62],
    ['Jul', '25 Jul S2', 190, 0.41, 0.40, 0.65],
    ['Jul', '27 Jul S1', 198, 0.37, 0.37, 0.61],
    ['Jul', '27 Jul S2', 186, 0.43, 0.42, 0.67],
    ['Aug', '26 Aug S1', 190, 0.41, 0.40, 0.66],
    ['Aug', '26 Aug S2', 184, 0.44, 0.43, 0.69],
    ['Aug', '27 Aug S1', 194, 0.39, 0.39, 0.64],
    ['Aug', '27 Aug S2', 188, 0.42, 0.41, 0.67],
    ['Aug', '31 Aug S1', 182, 0.45, 0.43, 0.70],
    ['Aug', '31 Aug S2', 186, 0.43, 0.42, 0.68],
    ['Sep', '01 Sep S2', 192, 0.40, 0.40, 0.65],
  ];
  y2021.forEach((x) => add(2021, ...x));

  // 2020 (16 Shifts)
  const y2020: RawRow[] = [
    ['Jan', '07 Jan S1', 184, 0.45, 0.42, 0.60],
    ['Jan', '07 Jan S2', 188, 0.43, 0.41, 0.58],
    ['Jan', '08 Jan S1', 178, 0.48, 0.44, 0.63],
    ['Jan', '08 Jan S2', 182, 0.46, 0.43, 0.61],
    ['Jan', '09 Jan S1', 176, 0.49, 0.45, 0.64],
    ['Jan', '09 Jan S2', 186, 0.44, 0.41, 0.59],
    ['Sep', '02 Sep S1', 192, 0.41, 0.39, 0.58],
    ['Sep', '02 Sep S2', 196, 0.39, 0.38, 0.56],
    ['Sep', '03 Sep S1', 188, 0.43, 0.40, 0.60],
    ['Sep', '03 Sep S2', 190, 0.42, 0.40, 0.59],
    ['Sep', '04 Sep S1', 184, 0.45, 0.42, 0.62],
    ['Sep', '04 Sep S2', 194, 0.40, 0.39, 0.57],
    ['Sep', '05 Sep S1', 186, 0.44, 0.41, 0.61],
    ['Sep', '05 Sep S2', 190, 0.42, 0.40, 0.59],
    ['Sep', '06 Sep S1', 182, 0.46, 0.43, 0.63],
    ['Sep', '06 Sep S2', 188, 0.43, 0.41, 0.60],
  ];
  y2020.forEach((x) => add(2020, ...x));

  // 2019 (16 Shifts)
  const y2019: RawRow[] = [
    ['Jan', '09 Jan S1', 218, 0.48, 0.42, 0.56],
    ['Jan', '09 Jan S2', 224, 0.45, 0.40, 0.54],
    ['Jan', '10 Jan S1', 212, 0.51, 0.44, 0.58],
    ['Jan', '10 Jan S2', 220, 0.47, 0.41, 0.55],
    ['Jan', '11 Jan S1', 216, 0.49, 0.43, 0.57],
    ['Jan', '11 Jan S2', 226, 0.44, 0.39, 0.53],
    ['Jan', '12 Jan S1', 222, 0.46, 0.40, 0.54],
    ['Jan', '12 Jan S2', 214, 0.50, 0.43, 0.58],
    ['Apr', '08 Apr S1', 220, 0.47, 0.41, 0.56],
    ['Apr', '08 Apr S2', 228, 0.44, 0.39, 0.53],
    ['Apr', '09 Apr S1', 216, 0.49, 0.42, 0.57],
    ['Apr', '09 Apr S2', 224, 0.45, 0.40, 0.55],
    ['Apr', '10 Apr S1', 214, 0.50, 0.43, 0.58],
    ['Apr', '10 Apr S2', 222, 0.46, 0.40, 0.55],
    ['Apr', '12 Apr S1', 218, 0.48, 0.42, 0.56],
    ['Apr', '12 Apr S2', 226, 0.44, 0.39, 0.54],
  ];
  y2019.forEach((x) => add(2019, ...x));

  // 2016–2018 (9 Papers)
  add(2018, 'Apr', '08 Apr Offline', 210, 0.54, 0.44, 0.58, 'CBSE Offline');
  add(2018, 'Apr', '15 Apr Online', 216, 0.50, 0.43, 0.56, 'CBSE CBT');
  add(2018, 'Apr', '16 Apr Online', 214, 0.51, 0.43, 0.57, 'CBSE CBT');
  add(2017, 'Apr', '02 Apr Offline', 224, 0.46, 0.40, 0.54, 'CBSE Offline');
  add(2017, 'Apr', '08 Apr Online', 218, 0.49, 0.42, 0.56, 'CBSE CBT');
  add(2017, 'Apr', '09 Apr Online', 220, 0.48, 0.41, 0.55, 'CBSE CBT');
  add(2016, 'Apr', '03 Apr Offline', 212, 0.53, 0.43, 0.57, 'Tough CBSE');
  add(2016, 'Apr', '09 Apr Online', 216, 0.50, 0.42, 0.56, 'CBSE CBT');
  add(2016, 'Apr', '10 Apr Online', 218, 0.49, 0.42, 0.55, 'CBSE CBT');

  return raw;
}

export const INITIAL_SHIFT_ARCHIVE: ShiftEntry[] = buildShiftArchive();

export function marksToPercentile(
  marks: number,
  shift: ShiftEntry,
  effectiveMaxMarks: number,
): number {
  const ratio = effectiveMaxMarks / shift.maxMarks;
  const m999 = shift.m999 * ratio;
  const m99 = shift.m99 * ratio;
  const m95 = shift.m95 * ratio;
  const m90 = shift.m90 * ratio;
  const m50 = Math.max(12, m90 * 0.36);

  const pts: [number, number][] = [
    [-effectiveMaxMarks * 0.25, 0.1],
    [0, 14.0],
    [m50, 50.0],
    [m90, 90.0],
    [m95, 95.0],
    [m99, 99.0],
    [m999, 99.9],
    [effectiveMaxMarks, 100.0],
  ];
  if (marks <= pts[0][0]) return 0.1;
  if (marks >= pts[pts.length - 1][0]) return 100.0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (marks >= x0 && marks <= x1) {
      const t = x1 === x0 ? 0 : (marks - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return 50.0;
}
