export interface Tugas {
  id: string;
  nama: string;
  deskripsi: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  deadline: string;
  mataKuliahId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  mataKuliah?: {
    id: string;
    nama: string;
    sks: number;
  };
}

export interface MataKuliah {
  id: string;
  nama: string;
  deskripsi: string;
  sks: number;
  userId: string;
  createdAt: string;
  updatedAt: string;
  /** Meetings in the semester. Older backends omit it; treat missing as 14. */
  totalPertemuan?: number;
  /** Minimum attendance in percent. Older backends omit it; treat missing as 80. */
  minKehadiran?: number;
  _count?: {
    tugas: number;
  };
}

/** One weighted part of a course grade, such as UTS or UAS. */
export interface KomponenNilai {
  id: string;
  nama: string;
  /** Weight in percent, 0–100. A course's weights should total 100. */
  bobot: number;
  /** Score 0–100, or null while it hasn't been graded. */
  nilai: number | null;
  mataKuliahId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export type StatusKehadiran = 'HADIR' | 'IZIN' | 'SAKIT' | 'ALPA';

/** Attendance for one meeting of a course. Meetings without a record are unrecorded. */
export interface Kehadiran {
  id: string;
  /** 1-based meeting number, up to the course's totalPertemuan. */
  pertemuanKe: number;
  status: StatusKehadiran;
  mataKuliahId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
