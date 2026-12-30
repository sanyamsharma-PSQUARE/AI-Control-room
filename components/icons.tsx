import { Article, Buildings, ChartLineUp, ChatsCircle, Lightbulb, ListChecks, SquaresFour, UsersThree, type Icon } from "@phosphor-icons/react";
import type { View } from "@/lib/views";

export const VIEW_ICON: Record<View, Icon> = { overview: SquaresFour, ideas: Lightbulb, content: Article, audience: UsersThree, companies: Buildings, results: ChartLineUp, rules: ListChecks, claude: ChatsCircle, preview: Article };
