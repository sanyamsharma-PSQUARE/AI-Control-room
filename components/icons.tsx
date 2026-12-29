import { Article, Buildings, ChartLineUp, ChatText, ChatsCircle, EnvelopeSimple, FilmSlate, Image as Picture, Lightbulb, ListChecks, SquaresFour, UsersThree, type Icon } from "@phosphor-icons/react";
import type { View } from "@/lib/views";
import type { Kind } from "./useRoom";

export const VIEW_ICON: Record<View, Icon> = { overview: SquaresFour, ideas: Lightbulb, content: Article, audience: UsersThree, companies: Buildings, results: ChartLineUp, rules: ListChecks, claude: ChatsCircle };
export const KIND_ICON: Record<Kind, Icon> = { poster: Picture, post: ChatText, newsletter: EnvelopeSimple, message: ChatsCircle, film: FilmSlate };
