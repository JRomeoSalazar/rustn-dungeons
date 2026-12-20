fn main() {
    let total = add_bonus(5, 2);
    println!("Golpe de {total}");
}

fn add_bonus(attack: i32, bonus: i32) -> i32 {
    attack + bonus
}
