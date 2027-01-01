// Does NOT compile, on purpose: a stopwatch reading and a wall clock reading are different types.
// Run: rustc due_orologi.rs
use std::time::{Instant, SystemTime};

fn main() {
    let cronometro = Instant::now();
    let parete = SystemTime::now();
    println!("{}", cronometro < parete);
}
