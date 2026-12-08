fn main() {
    let v = vec![1, 2, 3];
    let _it = v.iter().map(|x| { println!("lavoro su {x}"); x * 2 });
    println!("fine");
}
