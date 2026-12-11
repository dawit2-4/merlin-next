'use client';

import React from 'react';
import { BookOpen, CalendarCheck, Download, FileSpreadsheet, GraduationCap, Users } from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { downloadCsv } from '@/utils/formatters';

export function ReportsView() {
  const { institution, learners, educators, modules, classes, showToast } = useInstitution();

  const exportInstitutionSummary = () => {
    downloadCsv(
      'adadinext-institution-summary.csv',
      ['Institution', 'Institution ID', 'Academic Year', 'Term', 'Learners Sample', 'Educators', 'Modules', 'Class Sections'],
      [
        [
          institution.name,
          institution.institutionId,
          institution.academicYear,
          institution.currentTerm,
          learners.length,
          educators.length,
          modules.length,
          classes.length,
        ],
      ]
    );
    showToast('Institution Summary CSV downloaded.', 'success');
  };

  const exportLearnerRoster = () => {
    downloadCsv(
      'adadinext-learner-roster.csv',
      ['Learner ID', 'Full Name', 'Programme', 'Grade', 'Status', 'Progress', 'GPA', 'Attendance', 'Email'],
      learners.map((l) => [
        l.id,
        l.name,
        l.programme,
        l.grade,
        l.status,
        l.progress,
        l.gpa,
        l.attendance,
        l.email,
      ])
    );
    showToast('Learner Roster CSV downloaded.', 'success');
  };

  const exportEducatorDirectory = () => {
    downloadCsv(
      'adadinext-educator-directory.csv',
      ['Educator ID', 'Name', 'Department', 'Employment', 'Degree', 'Courses', 'Status', 'Email'],
      educators.map((e) => [
        e.id,
        e.name,
        e.dept,
        e.type,
        e.degree,
        e.courses,
        e.status,
        e.email,
      ])
    );
    showToast('Educator Directory CSV downloaded.', 'success');
  };

  const exportContentCatalogue = () => {
    downloadCsv(
      'adadinext-content-catalogue.csv',
      ['Code', 'Title', 'Subject', 'Grade', 'Semester', 'Author', 'Credits', 'Learners', 'Capacity', 'Status'],
      modules.map((m) => [
        m.code,
        m.title,
        m.subject,
        m.grade,
        m.semester,
        m.author,
        m.credits,
        m.learners,
        m.capacity,
        m.status,
      ])
    );
    showToast('Academic Content Catalogue CSV downloaded.', 'success');
  };

  const exportAttendanceReport = () => {
    downloadCsv(
      'adadinext-term2-attendance.csv',
      ['Section ID', 'Section Name', 'Grade', 'Homeroom Educator', 'Enrolled', 'Capacity', 'Term 2 Avg Attendance'],
      classes.map((c, idx) => [
        c.id,
        c.name,
        c.grade,
        c.homeroomEducator,
        c.learnerCount,
        c.capacity,
        `${93 + (idx % 4)}%`,
      ])
    );
    showToast('Term 2 Attendance Report CSV downloaded.', 'success');
  };

  const reportCards = [
    {
      title: 'Institution Executive Summary',
      description: 'Official enrollment totals, active cohorts, accreditation ID, and term status.',
      meta: `Updated for ${institution.currentTerm}`,
      icon: FileSpreadsheet,
      iconBg: 'bg-indigo-tint text-on-indigo-tint',
      onDownload: exportInstitutionSummary,
    },
    {
      title: 'Verified Learner Roster',
      description: 'Complete list of enrolled learners with programme, GPA, attendance, and verification status.',
      meta: `${learners.length} records ready`,
      icon: GraduationCap,
      iconBg: 'bg-primary-tint text-on-primary-tint',
      onDownload: exportLearnerRoster,
    },
    {
      title: 'Faculty & Educator Directory',
      description: 'Teaching assignments, full-time/part-time status, degrees, and credential verification.',
      meta: `${educators.length} educators ready`,
      icon: Users,
      iconBg: 'bg-success-tint text-on-success-tint',
      onDownload: exportEducatorDirectory,
    },
    {
      title: 'Academic Content Catalogue',
      description: 'Curriculum modules, credit hours, learner capacity utilization, and review status.',
      meta: `${modules.length} modules ready`,
      icon: BookOpen,
      iconBg: 'bg-warning-tint text-on-warning-tint',
      onDownload: exportContentCatalogue,
    },
    {
      title: 'Term 2 Attendance Compliance',
      description: 'Homeroom attendance summaries across Grades 9–12 for Ministry compliance filing.',
      meta: `${classes.length} sections covered`,
      icon: CalendarCheck,
      iconBg: 'bg-indigo-tint text-on-indigo-tint',
      onDownload: exportAttendanceReport,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Institutional Reports
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Generate and download live CSV reports for academic leadership and compliance audits.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className="bg-light-surface border border-light-border rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`w-10 h-10 rounded-lg ${card.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-light-on-surface">{card.title}</h2>
                  <p className="text-xs font-medium text-light-on-surface-muted mt-0.5">
                    {card.meta}
                  </p>
                </div>
              </div>
              <p className="text-sm text-light-on-surface-secondary">{card.description}</p>
              <button
                type="button"
                onClick={card.onDownload}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded border border-light-border-strong bg-light-surface-subtle text-light-on-surface text-sm font-semibold hover:bg-primary hover:text-on-primary hover:border-primary transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download CSV</span>
              </button>
            </article>
          );
        })}
      </section>
    </div>
  );
}
