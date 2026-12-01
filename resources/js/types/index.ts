export interface AdminUser {
    id: number;
    name: string;
    email: string;
    role: string;
    role_label?: string;
    portal_prefix?: string;
    position_title?: string | null;
    division_id?: number | null;
    division_name?: string | null;
    is_active?: boolean;
    is_super_admin?: boolean;
    permissions?: string[];
}

export interface SharedPageProps {
    auth: {
        admin: AdminUser | null;
    };
    badges?: {
        pending_articles: number;
        pending_programs?: number;
        pending_galleries?: number;
        open_reports: number;
        new_aspirations?: number;
        new_bullying?: number;
    };
    kasNotice?: {
        month_label: string;
        status: 'paid' | 'unpaid' | 'exempt';
        amount: number;
        paid_at?: string | null;
        overdue_count: number;
        balance: number;
        month_income: number;
        month_expense: number;
        bendahara_name: string;
    } | null;
    flash: {
        success?: string | null;
        error?: string | null;
        report_number?: string | null;
        bullying_ticket?: { ticket_code: string; pin: string } | null;
        bullying_track?: {
            ticket_code: string;
            category: string;
            urgency: string;
            urgency_label: string;
            status: string;
            status_label: string;
            bk_response?: string | null;
            created_at?: string | null;
            updated_at?: string | null;
        } | null;
    };
    appName: string;
    appDebug?: boolean;
    [key: string]: unknown;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

export interface EventItem {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    poster?: string | null;
    location?: string | null;
    start_date: string;
    end_date: string;
    period_year: string;
    status: 'draft' | 'upcoming' | 'ongoing' | 'completed' | 'archived';
    is_active: boolean;
    competitions_count?: number;
    competitions?: CompetitionItem[];
    creator?: { id: number; name: string } | null;
}

export interface RegistrationPeriodItem {
    id: number;
    competition_id: number;
    start_at: string;
    end_at: string;
    quota?: number | null;
    status: 'upcoming' | 'open' | 'closed' | 'unavailable';
    effective_status: 'upcoming' | 'open' | 'closed' | 'unavailable';
    manual_override: boolean;
    competition?: {
        id: number;
        name: string;
        quota: number;
        event?: { id: number; name: string } | null;
    };
}

export interface CompetitionItem {
    id: number;
    event_id: number;
    name: string;
    slug: string;
    description?: string | null;
    poster?: string | null;
    rules?: string | null;
    requirements?: string | null;
    competition_type: 'individual' | 'team';
    quota: number;
    max_entries_per_class?: number;
    schedule?: string | null;
    location?: string | null;
    publication_status: 'draft' | 'published' | 'archived';
    participants_count?: number;
    public_participants_count?: number;
    event?: {
        id: number;
        name: string;
        slug?: string;
        period_year?: string;
        location?: string | null;
        start_date?: string;
        end_date?: string;
    } | null;
    latest_registration_period?: RegistrationPeriodItem | null;
    latestRegistrationPeriod?: RegistrationPeriodItem | null;
}

export interface SchoolClassItem {
    id: number;
    name: string;
    grade: 'X' | 'XI' | 'XII';
    major?: string | null;
    is_active?: boolean;
}

export interface ParticipantItem {
    id: number;
    competition_id: number;
    school_class_id?: number | null;
    registration_number?: string;
    full_name: string;
    class: string;
    team_name?: string | null;
    members?: string | null;
    verification_status?: 'pending_verification' | 'under_review' | 'needs_revision' | 'accepted' | 'rejected';
    public_visibility?: boolean;
    notes?: string | null;
    registered_at?: string;
    status_updated_at?: string | null;
    updated_at?: string;
    competition?: {
        id: number;
        name: string;
        slug?: string;
        competition_type?: 'individual' | 'team';
        event?: { id: number; name: string } | null;
    } | null;
    status_updater?: { id: number; name: string } | null;
}

export interface AnnouncementItem {
    id: number;
    event_id?: number | null;
    competition_id?: number | null;
    title: string;
    slug: string;
    content: string;
    image?: string | null;
    publication_status?: 'draft' | 'scheduled' | 'published' | 'archived';
    published_at?: string | null;
    event?: { id: number; name: string; period_year?: string } | null;
    competition?: { id: number; name: string; slug?: string } | null;
    creator?: { id: number; name: string } | null;
}

export interface ReportUpdateItem {
    id: number;
    report_id: number;
    note: string;
    status: string;
    created_at: string;
    admin?: { id: number; name: string; role?: string } | null;
}

export interface RegistrationReportItem {
    id: number;
    report_number: string;
    reporter_name: string;
    reporter_class: string;
    competition_id?: number | null;
    participant_reference?: string | null;
    report_type: string;
    description: string;
    contact_info?: string | null;
    status: 'new' | 'under_review' | 'awaiting_info' | 'resolved' | 'rejected';
    created_at: string;
    competition?: { id: number; name: string } | null;
    updates?: ReportUpdateItem[];
}

export interface ActivityLogItem {
    id: number;
    activity_type: string;
    description: string;
    subject_type?: string | null;
    subject_id?: number | null;
    old_values?: Record<string, unknown> | null;
    new_values?: Record<string, unknown> | null;
    created_at: string;
    admin?: { id: number; name: string; role?: string } | null;
}

