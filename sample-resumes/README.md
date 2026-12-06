# Sample Fictional Resumes

All resumes in this folder are **100% fictional** (using reserved `example.com` addresses and synthetic phone numbers) and cover varied layouts and edge cases for testing HireLens.

## Sample Guide (for "Frontend Developer Intern": Required `React, JavaScript, HTML, CSS`, Nice-to-have `Node.js, Git`, Min Exp `1` yr)

| File | Purpose / Edge Case Tested |
| --- | --- |
| `01_priya_sharma.txt` | PDF Sample A baseline (`1.5 yrs`, `ReactJS/HTML5/Git` -> expected score **77.5**) |
| `02_arjun_mehta.txt` | PDF Sample B baseline (`6 months` -> `0.5 yrs`, missing phone -> expected score **42.5**) |
| `03_neha_verma_no_email.txt` | Missing email (`email: null`), alias normalization (`JS`, `HTML5`, `CSS3`, `NodeJS`) |
| `04_rohan_kulkarni_no_experience.txt` | No work experience (`0.0 yrs`), ignores `4-year degree (2020 - 2024)` education dates |
| `05_sneha_iyer_aliases.txt` | Case-insensitive aliases (`react.js`, `ES6`, `HTML5`, `CSS3`, `NodeJS`, `ExpressJS`, `Postgres`) + `18 months` (`1.5 yrs`) |
| `06_karan_patel_no_phone.txt` | Missing phone (`phone: null`) with full required skills |
| `07_ananya_rao_months_format.txt` | Month-to-year conversion (`18 months` -> `1.5 yrs`) + all required & nice-to-have skills |
| `08_vikram_nair_senior_frontend.txt` | High-scoring senior match (`4 yrs`, full skill match -> **100.0**) |
| `09_divya_duplicate_email.txt` | Duplicate email check (`PRIYA.SHARMA@example.com` matches `01_priya_sharma.txt`) |
| `10_aarav_duplicate_phone.txt` | Duplicate phone check (`9876543210` matches `+91 98765 43210` in `01_priya_sharma.txt`) |
| `11_kabir_substring_trap.txt` | Verifies `GitHub` does not falsely match `Git` and `digital` does not match `Git` |
| `12_meera_pipe_header.txt` | Single-line pipe-delimited header (`Name | email | phone`) + `Experience: 1 year` |
| `13_siddharth_backend.txt` | Non-frontend profile (`Python`, `FastAPI`, `PostgreSQL`, `Docker`) for low-score ranking |
| `14_tanya_ui_developer.txt` | Compound experience phrase (`1 year 6 months`) + partial skill overlap |
| `15_aditya_no_contact.txt` | Missing both email and phone (`email: null`, `phone: null`) |
| `16_pooja_multi_role.txt` | Multiple internship durations summed (`6 months` + `6 months` -> `1.0 yr`) |
| `17_nikhil_java_spring.txt` | Backend Java/Spring Boot profile (`Spring Boot`, `PostgreSQL`, `REST APIs`) |
| `18_ishita_date_ranges.txt` | Date range parsing inside Experience (`Jan 2023 - Jul 2024`) while ignoring Education dates (`Aug 2018 - May 2022`) |
| `19_rahul_lowercase.txt` | All-lowercase resume layout + fractional months (`9 months` -> `0.75 yrs`) |
| `20_zara_bullets.txt` | Bullet-point layout with full required + nice-to-have match |
