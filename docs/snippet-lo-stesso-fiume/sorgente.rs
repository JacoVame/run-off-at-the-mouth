fn main() {
    let mut v = vec![1, 2, 3];
    let it = v.iter().filter(|&&n| n > 1);
    v.push(4);
    println!("{}", it.count());
}
