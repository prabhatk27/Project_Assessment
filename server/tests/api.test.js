const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

// Configure isolated temp data file & upload dir before requiring app/config
const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'hirelens-api-test-'));
process.env.DATA_FILE = path.join(testRoot, 'db.json');
process.env.UPLOAD_DIR = path.join(testRoot, 'uploads');

jest.mock('../src/services/scorerService', () => {
  const actual = jest.requireActual('../src/services/scorerService');
  return {
    ...actual,
    checkScorerHealth: jest.fn(),
    scoreResume: jest.fn(),
    extractPdfText: jest.fn(),
  };
});

const app = require('../src/app');
const scorerService = require('../src/services/scorerService');

beforeEach(() => {
  if (fs.existsSync(process.env.DATA_FILE)) {
    fs.unlinkSync(process.env.DATA_FILE);
  }
  jest.clearAllMocks();
  scorerService.checkScorerHealth.mockResolvedValue({
    status: 'ok',
    url: 'http://127.0.0.1:8000',
  });
});

afterAll(() => {
  fs.rmSync(testRoot, { recursive: true, force: true });
});

describe('HireLens REST API', () => {
  test('GET /health returns API and scorer availability', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.scorer.status).toBe('ok');
  });

  test('POST /api/jobs validates input and lists jobs newest first', async () => {
    const badRes = await request(app).post('/api/jobs').send({
      title: '',
      required_skills: ['React'],
      min_experience_years: -2,
    });
    expect(badRes.status).toBe(400);
    expect(badRes.body.error).toBeTruthy();

    const job1Res = await request(app).post('/api/jobs').send({
      title: 'Backend Developer Intern',
      required_skills: ['Node.js', 'SQL'],
      nice_to_have: ['Docker'],
      min_experience_years: 0,
    });
    expect(job1Res.status).toBe(201);
    expect(job1Res.body.id).toBeTruthy();

    // Small delay so created_at ordering is strictly distinct
    await new Promise((r) => setTimeout(r, 15));

    const job2Res = await request(app).post('/api/jobs').send({
      title: 'Frontend Developer Intern',
      required_skills: ['React', 'JavaScript', 'HTML', 'CSS'],
      nice_to_have: ['Node.js', 'Git'],
      min_experience_years: 1,
    });
    expect(job2Res.status).toBe(201);

    const listRes = await request(app).get('/api/jobs');
    expect(listRes.status).toBe(200);
    expect(listRes.body.jobs).toHaveLength(2);
    expect(listRes.body.jobs[0].title).toBe('Frontend Developer Intern');
    expect(listRes.body.jobs[1].title).toBe('Backend Developer Intern');

    const detailRes = await request(app).get(`/api/jobs/${job2Res.body.id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.applicant_count).toBe(0);

    const missingRes = await request(app).get('/api/jobs/does-not-exist');
    expect(missingRes.status).toBe(404);
  });

  test('Candidate upload, duplicate detection, filtering, sorting, and PATCH updates', async () => {
    const jobRes = await request(app).post('/api/jobs').send({
      title: 'Frontend Developer Intern',
      required_skills: ['React', 'JavaScript', 'HTML', 'CSS'],
      nice_to_have: ['Node.js', 'Git'],
      min_experience_years: 1,
    });
    const jobId = jobRes.body.id;

    scorerService.scoreResume
      .mockResolvedValueOnce({
        name: 'Priya Sharma',
        email: 'priya.sharma@example.com',
        phone: '+91 98765 43210',
        skills_found: ['React', 'JavaScript', 'HTML', 'Git', 'Figma'],
        years_experience: 1.5,
        matched_required: ['React', 'JavaScript', 'HTML'],
        missing_required: ['CSS'],
        matched_nice_to_have: ['Git'],
        score: 77.5,
      })
      .mockResolvedValueOnce({
        name: 'Arjun Mehta',
        email: 'arjun.m@example.com',
        phone: null,
        skills_found: ['Python', 'Django', 'HTML', 'CSS', 'SQL'],
        years_experience: 0.5,
        matched_required: ['HTML', 'CSS'],
        missing_required: ['React', 'JavaScript'],
        matched_nice_to_have: [],
        score: 42.5,
      })
      .mockResolvedValueOnce({
        name: 'Priya S (Duplicate)',
        email: 'PRIYA.SHARMA@example.com',
        phone: null,
        skills_found: ['React'],
        years_experience: 1.5,
        matched_required: ['React'],
        missing_required: ['JavaScript', 'HTML', 'CSS'],
        matched_nice_to_have: [],
        score: 40.0,
      });

    // Mixed batch: 2 valid .txt + 1 invalid .docx should still succeed for valid files
    const uploadRes = await request(app)
      .post(`/api/jobs/${jobId}/candidates`)
      .attach('resumes', Buffer.from('Priya Sharma\npriya.sharma@example.com'), 'priya.txt')
      .attach('resumes', Buffer.from('Arjun Mehta\narjun.m@example.com'), 'arjun.txt')
      .attach('resumes', Buffer.from('binary'), 'bad.docx');

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.uploaded_count).toBe(2);
    expect(uploadRes.body.failed_count).toBe(1);

    // Upload duplicate email
    const dupRes = await request(app)
      .post(`/api/jobs/${jobId}/candidates`)
      .attach('resumes', Buffer.from('Priya S\nPRIYA.SHARMA@example.com'), 'priya_dup.txt');
    expect(dupRes.status).toBe(201);
    expect(dupRes.body.results[0].candidate.is_duplicate).toBe(true);

    // Default list is sorted by score descending
    const listRes = await request(app).get(`/api/jobs/${jobId}/candidates?sort=score`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.candidates.map((c) => c.name)).toEqual([
      'Priya Sharma',
      'Arjun Mehta',
      'Priya S (Duplicate)',
    ]);

    // Filter minScore
    const minScoreRes = await request(app).get(`/api/jobs/${jobId}/candidates?minScore=50`);
    expect(minScoreRes.status).toBe(200);
    expect(minScoreRes.body.candidates).toHaveLength(1);
    expect(minScoreRes.body.candidates[0].name).toBe('Priya Sharma');

    // Invalid query param
    const badFilterRes = await request(app).get(`/api/jobs/${jobId}/candidates?status=unknown`);
    expect(badFilterRes.status).toBe(400);

    const priyaId = listRes.body.candidates[0].id;

    // Update note & shortlist
    const patchNoteRes = await request(app).patch(`/api/candidates/${priyaId}`).send({
      status: 'shortlisted',
      recruiter_note: 'Strong React & JS foundation <script>alert(1)</script>',
    });
    expect(patchNoteRes.status).toBe(200);
    expect(patchNoteRes.body.status).toBe('shortlisted');

    // Update status without recruiter_note preserves existing note
    const patchStatusOnly = await request(app).patch(`/api/candidates/${priyaId}`).send({
      status: 'shortlisted',
    });
    expect(patchStatusOnly.status).toBe(200);
    expect(patchStatusOnly.body.recruiter_note).toBe('Strong React & JS foundation <script>alert(1)</script>');

    // Invalid status rejected
    const badPatch = await request(app).patch(`/api/candidates/${priyaId}`).send({
      status: 'hired',
    });
    expect(badPatch.status).toBe(400);

    // Filter status=shortlisted
    const shortlistedRes = await request(app).get(`/api/jobs/${jobId}/candidates?status=shortlisted`);
    expect(shortlistedRes.status).toBe(200);
    expect(shortlistedRes.body.candidates).toHaveLength(1);

    // HTML Report includes only shortlisted candidate and escapes HTML
    const reportRes = await request(app).get(`/api/jobs/${jobId}/report`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.headers['content-type']).toMatch(/text\/html/);
    expect(reportRes.text).toContain('Priya Sharma');
    expect(reportRes.text).not.toContain('Arjun Mehta');
    expect(reportRes.text).not.toContain('<script>alert(1)</script>');
    expect(reportRes.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  test('Rejects single invalid file type, oversized file, and reports scorer downtime cleanly', async () => {
    const jobRes = await request(app).post('/api/jobs').send({
      title: 'QA Engineer',
      required_skills: ['Testing'],
      min_experience_years: 1,
    });
    const jobId = jobRes.body.id;

    // Empty report message when no shortlisted candidates
    const emptyReportRes = await request(app).get(`/api/jobs/${jobId}/report`);
    expect(emptyReportRes.status).toBe(200);
    expect(emptyReportRes.text).toContain('No candidates shortlisted yet');

    // Unsupported file type only
    const badExtRes = await request(app)
      .post(`/api/jobs/${jobId}/candidates`)
      .attach('resumes', Buffer.from('hello'), 'resume.exe');
    expect(badExtRes.status).toBe(400);
    expect(badExtRes.body.error).toMatch(/Unsupported file type/i);

    // Over 2 MB file
    const bigBuffer = Buffer.alloc(2 * 1024 * 1024 + 100, 'a');
    const bigRes = await request(app)
      .post(`/api/jobs/${jobId}/candidates`)
      .attach('resumes', bigBuffer, 'huge.txt');
    expect(bigRes.status).toBe(400);
    expect(bigRes.body.error).toMatch(/2 MB/i);

    // Scorer unavailable -> 503
    const err503 = new Error('Resume scoring service is unavailable or timed out.');
    err503.statusCode = 503;
    scorerService.scoreResume.mockRejectedValueOnce(err503);

    const downRes = await request(app)
      .post(`/api/jobs/${jobId}/candidates`)
      .attach('resumes', Buffer.from('Candidate\ntest@example.com'), 'valid.txt');
    expect(downRes.status).toBe(503);
    expect(downRes.body.error).toMatch(/unavailable/i);
  });
});
