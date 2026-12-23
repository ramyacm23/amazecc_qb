export interface QBankCourse {
  code: string;
  /** Titles of the approved papers for this course (the API returns one row per paper). */
  papers: string[];
}

export interface QBankPaper {
  source_id: string;
  title: string;
  file_url: string;
  source_type: string;
  exam_semester: string;
  exam_year: string | number;
  course_code: string;
}

export interface QBankQuestion {
  question_id: string;
  source_id?: string;
  question_number?: string | number | null;
  /** Set on bookmarked copies so the Saved view can group by course. */
  course_code?: string;
  question_text: string;
  question_type: "MCQ" | "Descriptive" | string;
  options?: Record<string, string> | null;
  correct_answer?: string | null;
  marks?: number | null;
  topic_name?: string | null;
  source_type?: string;
  exam_semester?: string;
  exam_year?: string | number;
  image_url?: string | null;
  diagram_url?: string | null;
}
