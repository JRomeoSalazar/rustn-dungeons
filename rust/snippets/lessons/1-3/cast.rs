fn main() {
    let coins: i32 = 5;
    let luck: f64 = 1.5;
    let exact = coins as f64 * luck;
    let loot = exact as i32;
    println!("{exact} se queda en {loot}");
}
