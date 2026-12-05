#!/usr/bin/env Rscript

# Generate print-friendly static figures used as a no-JavaScript fallback and
# as an audit trail for the browser story.

suppressPackageStartupMessages({
  library(ggplot2)
  library(readr)
  library(dplyr)
  library(scales)
})

dir.create("assets/figures", recursive = TRUE, showWarnings = FALSE)
navy <- "#14283F"
blue <- "#527B9B"
amber <- "#D18A45"
paper <- "#F7F5F0"
charcoal <- "#25313C"

annual <- read_csv("data/derived/annual_summary.csv", show_col_types = FALSE)
p <- ggplot(annual, aes(year, fatal_share)) +
  geom_ribbon(aes(ymin = ci_lower, ymax = ci_upper), fill = blue, alpha = .16) +
  geom_line(color = blue, linewidth = 1.1) +
  geom_point(aes(color = year == 2016), size = 2.8) +
  scale_color_manual(values = c(`TRUE` = amber, `FALSE` = navy), guide = "none") +
  scale_y_continuous(labels = label_percent(accuracy = 1), limits = c(.20, .42), expand = c(0, 0)) +
  scale_x_continuous(breaks = 2016:2025) +
  labs(x = NULL, y = "Fatal share among recorded severe crashes", caption = "Shaded bands are pointwise 95% Wilson intervals.") +
  theme_minimal(base_family = "sans", base_size = 11) +
  theme(plot.background = element_rect(fill = paper, color = NA), panel.background = element_rect(fill = paper, color = NA), panel.grid.minor = element_blank(), panel.grid.major.x = element_blank(), axis.title = element_text(color = charcoal), axis.text = element_text(color = charcoal), plot.caption = element_text(color = charcoal, hjust = 0))
ggsave("assets/figures/annual-fatal-share.png", p, width = 9, height = 4.7, dpi = 180, bg = paper)

subgroups <- read_csv("data/derived/alcohol_lighting_summary.csv", show_col_types = FALSE)
p2 <- ggplot(subgroups, aes(lighting, fatal_share, color = alcohol_status, group = alcohol_status)) +
  geom_line(linewidth = 1) + geom_point(size = 3) +
  scale_color_manual(values = c("No recorded alcohol involvement" = blue, "Alcohol involved" = amber)) +
  scale_y_continuous(labels = label_percent(accuracy = 1), limits = c(.20, .42), expand = c(0, 0)) +
  labs(x = NULL, y = "Fatal share", color = NULL, caption = "Unadjusted descriptive comparison; subgroup denominators are shown in the story.") +
  theme_minimal(base_family = "sans", base_size = 11) +
  theme(plot.background = element_rect(fill = paper, color = NA), panel.background = element_rect(fill = paper, color = NA), panel.grid.minor = element_blank(), panel.grid.major.x = element_blank(), axis.title = element_text(color = charcoal), axis.text = element_text(color = charcoal), legend.position = "bottom", plot.caption = element_text(color = charcoal, hjust = 0))
ggsave("assets/figures/alcohol-lighting-share.png", p2, width = 9, height = 4.7, dpi = 180, bg = paper)

model <- read_csv("data/derived/model_summary.csv", show_col_types = FALSE) |>
  mutate(label = factor(label, levels = rev(label)))
p3 <- ggplot(model, aes(odds_ratio, label)) +
  geom_vline(xintercept = 1, linetype = "dashed", color = "#8997A4") +
  geom_segment(aes(x = ci_lower, xend = ci_upper, y = label, yend = label), color = blue, linewidth = .9) +
  geom_point(size = 3, color = amber) +
  scale_x_log10(breaks = c(.5, 1, 1.5, 2), limits = c(.5, 2.1)) +
  labs(x = "Adjusted odds ratio (log scale)", y = NULL, caption = "Local additive logistic refit; conventional standard errors.") +
  theme_minimal(base_family = "sans", base_size = 11) +
  theme(plot.background = element_rect(fill = paper, color = NA), panel.background = element_rect(fill = paper, color = NA), panel.grid.minor = element_blank(), panel.grid.major.y = element_blank(), axis.title = element_text(color = charcoal), axis.text = element_text(color = charcoal), plot.caption = element_text(color = charcoal, hjust = 0))
ggsave("assets/figures/model-forest.png", p3, width = 9, height = 4.7, dpi = 180, bg = paper)

message("Static audit figures written to assets/figures/.")
