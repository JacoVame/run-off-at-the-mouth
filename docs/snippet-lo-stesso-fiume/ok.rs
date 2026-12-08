fn main() {
    // Il vuoto: all() su un iteratore vuoto.
    let v: Vec<i32> = vec![];
    println!("{}", v.iter().all(|_| false));
    println!("{}", v.iter().any(|_| true));
    // Un iteratore consumato una sola volta.
    let w = vec![1, 2, 3];
    let it = w.iter().filter(|&&n| n > 1);
    println!("{}", it.count());
}
