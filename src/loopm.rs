//! Marketing loop: ladders, reading depth, and since-marker verdicts.
mod band;
mod clock;
mod fold;
mod matcher;
mod matcher_parse;
mod quant;
mod text;

#[cfg(test)]
mod fold_test;

pub use band::{count_band, ratio_shift};
pub use clock::{vancouver_day, vancouver_hour};
pub use fold::{Grain, fold};
pub use matcher::Hit;
pub use matcher_parse::{parse_ladder, steps_value};
pub use quant::{Sample, depth_point, reading_report};
