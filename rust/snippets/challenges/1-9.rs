fn main() {
    let health = 20;
    let mut wounded = health;
    wounded -= 5;

    let name = String::from("Tuerca");
    let mut title = name.clone();
    title.push_str(" la Chatarrera");

    println!("{health} y {wounded}");
    println!("{name} y {title}");
}
