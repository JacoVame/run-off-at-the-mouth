use std::collections::HashSet;
fn main() {
    let mut s = HashSet::new();
    println!("{} {} len={}", s.insert(1), s.insert(1), s.len());
}
