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
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  courseId: Annotation<string>({
    reducer: replaceValue,
    default: () => "",
  }),
  callId: Annotation<string | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  channel: Annotation<CallChannel>({
    reducer: replaceValue,
    default: () => "web_demo",
  }),
  callerPhone: Annotation<string | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  courseContext: Annotation<CourseContext | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  demoOverrides: Annotation<DemoOverrides>({
    reducer: (current, next) => ({ ...current, ...next }),
    default: () => ({}),
  }),
  nowIso: Annotation<string | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  shopOpen: Annotation<boolean>({
    reducer: replaceValue,
    default: () => true,
  }),
  shopHoursSummary: Annotation<string>({
    reducer: replaceValue,
    default: () => "",
  }),
  smsCount: Annotation<number>({
    reducer: replaceValue,
    default: () => 0,
  }),
  transferRequested: Annotation<boolean>({
    reducer: replaceValue,
    default: () => false,
  }),
  transferDestination: Annotation<string | null>({
    reducer: replaceValue,
    default: () => null,
  }),
  pendingGuardDecisions: Annotation<GuardDecision[]>({
    reducer: replaceValue,
    default: () => [],
  }),
  actionsTaken: Annotation<CallActions>({
    reducer: (current, next) => ({ ...current, ...next }),
    default: () => ({ ...DEFAULT_CALL_ACTIONS }),
  }),
  lastSmsPreview: Annotation<SmsPreview | null>({
    reducer: replaceValue,
    default: () => null,
  }),
});

export type LiveCallState = typeof LiveCallStateAnnotation.State;

export type LiveCallUpdate = typeof LiveCallStateAnnotation.Update;
