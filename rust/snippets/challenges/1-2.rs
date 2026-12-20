fn main() {
    let max_health = 20; //@max
    let mut health = max_health; //@health
    health -= 5; //@hit
    max_health = 25; //@raise
    println!("Vida: {health}/{max_health}");
}
