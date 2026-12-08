fn main() {
    let w = vec![1, 2, 3];
    let it = w.iter().filter(|&&n| n > 1);
    println!("{}", it.count());
    println!("{}", it.count());
}
