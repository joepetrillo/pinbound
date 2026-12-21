import type { BaseMessage } from "@langchain/core/messages";
import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import type {
  CallActions,
  CallChannel,
  CallbackCategory,
  CourseHours,
  DailyStatus,
} from "@pinbound/db/types";

export interface CourseFaqItem {
  question: string;
  answer: string;
}

export interface CourseContext {
  id: string;
  slug: string;
  isDemo: boolean;
  name: string;
  timezone: string;
  bookingUrl: string | null;
  greeting: string;
  hours: CourseHours;
  ratesText: string;
  policiesText: string;
  publicPhone: string | null;
  pinboundPhone: string | null;
  transferPhone: string | null;
  dailyStatus: DailyStatus;
  faqs: CourseFaqItem[];
}

export interface DemoOverrides {
  frostDelay?: boolean;
  frostDelayUntil?: string;
  cartPathOnly?: boolean;
  afterHours?: boolean;
}

export interface SmsPreview {
  to: string;
  body: string;
  bookingUrl: string;
  simulated: boolean;
  sentAt: string;
}

export type GuardDecision =
  | {
      toolCallId: string;
      toolName: string;
      status: "blocked";
      reason: string;
    }
  | {
      toolCallId: string;
      toolName: "send_booking_link_sms";
      status: "approved" | "simulated";
      reason: string;
      phoneNumber: string;
      bookingUrl: string;
      courseName: string;
    }
  | {
      toolCallId: string;
      toolName: "transfer_to_pro_shop";
      status: "approved";
      reason: string;
      transferPhone: string;
      callerReason: string;
    }
  | {
      toolCallId: string;
      toolName: "take_callback_message";
      status: "approved";
      reason: string;
      callerName: string;
      callerPhone: string;
      category: CallbackCategory;
      notes: string;
    };

const DEFAULT_CALL_ACTIONS: CallActions = {
  smsSent: false,
  smsSimulated: false,
  transferAttempted: false,
  transferSucceeded: false,
};

const replaceValue = <T>(_current: T, next: T) => next;

export const LiveCallStateAnnotation = Annotation.Root({
  actionsTaken: Annotation<CallActions>({
    default: () => ({ ...DEFAULT_CALL_ACTIONS }),
    reducer: (current, next) => ({ ...current, ...next }),
  }),
  callId: Annotation<string | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  callerPhone: Annotation<string | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  channel: Annotation<CallChannel>({
    default: () => "web_demo",
    reducer: replaceValue,
  }),
  courseContext: Annotation<CourseContext | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  courseId: Annotation<string>({
    default: () => "",
    reducer: replaceValue,
  }),
  demoOverrides: Annotation<DemoOverrides>({
    default: () => ({}),
    reducer: (current, next) => ({ ...current, ...next }),
  }),
  lastSmsPreview: Annotation<SmsPreview | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  messages: Annotation<BaseMessage[]>({
    default: () => [],
    reducer: messagesStateReducer,
  }),
  nowIso: Annotation<string | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  pendingGuardDecisions: Annotation<GuardDecision[]>({
    default: () => [],
    reducer: replaceValue,
  }),
  shopHoursSummary: Annotation<string>({
    default: () => "",
    reducer: replaceValue,
  }),
  shopOpen: Annotation<boolean>({
    default: () => true,
    reducer: replaceValue,
  }),
  smsCount: Annotation<number>({
    default: () => 0,
    reducer: replaceValue,
  }),
  transferDestination: Annotation<string | null>({
    default: () => null,
    reducer: replaceValue,
  }),
  transferRequested: Annotation<boolean>({
    default: () => false,
    reducer: replaceValue,
  }),
});

export type LiveCallState = typeof LiveCallStateAnnotation.State;

export type LiveCallUpdate = typeof LiveCallStateAnnotation.Update;
