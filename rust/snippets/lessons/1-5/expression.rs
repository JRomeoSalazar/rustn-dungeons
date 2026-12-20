fn main() {
    let is_critical = true;
    let damage = if is_critical { 6 } else { 3 };
    println!("Daño: {damage}");
}
