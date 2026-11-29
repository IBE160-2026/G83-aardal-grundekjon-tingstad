// Public surface of the `coach` slice (AD-1). Other code imports this slice only through this file.
// Owns coach messages and change proposals (AD-3, AD-9, AD-10). Filled from Epic 4.
// Every function takes the user id as its first argument and enforces its own rules.

export {
  answerSwapOfferAction,
  approveProposalAction,
  rejectProposalAction,
  sendCoachMessageAction,
} from "./actions";
export { CHAT_MESSAGES, limitReply, MAX_MESSAGE_LENGTH, ruleBreakReply, sendMessage } from "./chat";
export type { ChatMedical, ChatProposal, ChatReply } from "./chat";
export { CoachChat } from "./components/coach-chat";
export { CHAT_HISTORY_SIZE, listMessages } from "./messages";
export type { ChatMessage } from "./messages";
export { answerSwapOffer, approveProposal, rejectProposal, SWAP_REPLY } from "./proposals";
export type { ProposalUpdate, SwapAnswer } from "./proposals";
export { classifyMedical, R11_REPLY, SWAP_QUESTION } from "./medical";
