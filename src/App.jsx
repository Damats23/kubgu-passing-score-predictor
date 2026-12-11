import { useState, useRef } from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'

import historyData from './data/history_passing_scores.json'
import predictionsData from './data/predictions_ridge.json'
import subjectsData from './data/subjects_by_direction.json'

import './App.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
)

// Шапка сайта
function Header() {
  return (
    <header className="header">
      <div className="logo">
        <img
          src="/images/символ_кубгу_длин.png"
          alt="Кубанский государственный университет"
        />
      </div>

      <nav>
        <a
          href="https://www.kubsu.ru/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Официальный сайт университета
        </a>
      </nav>
    </header>
  )
}

// Нижняя часть сайта
function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <img
          src="/images/символ_кубгу.png"
          alt="Символ КубГУ"
          className="footer-logo"
        />

        <div className="footer-info">
          <h3>Кубанский государственный университет</h3>
          <p>350040, г. Краснодар, ул. Ставропольская, 149</p>

          <div className="footer-contacts">
            <div>
              <strong>Приёмная комиссия</strong>
              <p>Тел.: +7 (861) 219-95-30</p>
              <p>E-mail: abitur@kubsu.ru</p>
            </div>

            <div>
              <strong>Приёмная ректора</strong>
              <p>Тел.: +7 (861) 219-95-02</p>
              <p>E-mail: rector@kubsu.ru</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

// Форма прогноза
function ExamForm() {
  const [direction, setDirection] = useState('')
  const [scores, setScores] = useState({})
  const [optionalSubject, setOptionalSubject] = useState('')
  const [showErrors, setShowErrors] = useState(false)
  const [showResult, setShowResult] = useState(false)
  const [isDirectionOpen, setIsDirectionOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const chartRef = useRef(null)

  const directions = Array.from(
    new Map(
      historyData.map((item) => [
        `${item.specialty_code}|${item.program_name}`,
        {
          code: item.specialty_code,
          name: item.program_name,
          faculty: item.faculty
        }
      ])
    ).values()
  ).sort((a, b) => {
    const facultyCompare = (a.faculty || '').localeCompare(
      b.faculty || '',
      'ru'
    )

    if (facultyCompare !== 0) {
      return facultyCompare
    }

    return a.name.localeCompare(b.name, 'ru')
  })

  const selectedDirection = directions.find(
    (item) => `${item.code}|${item.name}` === direction
  )

  const directionHistory = selectedDirection
    ? historyData
        .filter(
          (item) =>
            item.specialty_code === selectedDirection.code &&
            item.program_name === selectedDirection.name
        )
        .sort((a, b) => a.year - b.year)
    : []

  const directionSubjects = selectedDirection
    ? subjectsData.directions.find(
        (item) =>
          item.specialty_code === selectedDirection.code &&
          item.program_name === selectedDirection.name
      )
    : null

  const forecast = selectedDirection
    ? predictionsData.future_forecasts.find(
        (item) =>
          item.specialty_code === selectedDirection.code &&
          item.program_name === selectedDirection.name
      )
    : null

  const forecastScore = forecast
    ? forecast.predicted_passing_score
    : null

  const requiredSubjects = directionSubjects
    ? directionSubjects.requiredSubjects || []
    : []

  const choiceSubjects = directionSubjects
    ? directionSubjects.choiceSubjects || []
    : []

  const hasSubjectData =
    directionSubjects &&
    ['confirmed_manual', 'matched_by_code'].includes(
      directionSubjects.status
    ) &&
    requiredSubjects.length > 0

  function checkScore(score) {
    if (score === undefined || score === '') {
      return 'Заполните поле'
    }

    const numberScore = Number(score)

    if (!Number.isFinite(numberScore) || numberScore < 0 || numberScore > 100) {
      return 'Балл должен быть от 0 до 100'
    }

    return ''
  }

  function handleScoreChange(subject, value) {
    setScores((previousScores) => ({
      ...previousScores,
      [subject]: value
    }))

    setShowResult(false)
  }

  const applicantSubjects = [
    ...requiredSubjects,
    ...(optionalSubject ? [optionalSubject] : [])
  ]

  const applicantScore = applicantSubjects.reduce(
    (total, subject) => total + Number(scores[subject] || 0),
    0
  )

    function handleSubmit() {
      setShowErrors(true)

      if (!direction || !hasSubjectData) {
        return
      }

      if (choiceSubjects.length > 0 && !optionalSubject) {
        return
      }

      for (const subject of applicantSubjects) {
        if (checkScore(scores[subject])) {
          return
        }
      }

      setShowResult(true)

      setTimeout(() => {
        chartRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
      }, 100)
    }

  // Данные для графика
  const chartLabels = directionHistory.map((item) => item.year)

  if (forecast) {
    chartLabels.push(predictionsData.target_forecast_year)
  }

  const historyChartValues = directionHistory.map(
    (item) => item.passing_score
  )

  if (forecast) {
    historyChartValues.push(null)
  }

  const forecastLineValues = forecast
    ? [
        ...directionHistory.slice(0, -1).map(() => null),
        directionHistory[directionHistory.length - 1]?.passing_score,
        forecastScore
      ]
    : []

  const applicantLineColor =
    forecast && applicantScore >= forecastScore
      ? '#28a745'
      : '#dc3545'

  const applicantChartValues = chartLabels.map(
    () => applicantScore
  )

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        label: 'Исторические проходные баллы',
        data: historyChartValues,
        borderColor: '#2389d1',
        backgroundColor: '#2389d1',
        tension: 0.3,
        borderWidth: 3
      },

      ...(forecast
        ? [
            {
              label: 'Прогнозируемый проходной балл',
              data: forecastLineValues,
              borderColor: '#f39c32',
              backgroundColor: '#f39c32',
              borderDash: [7, 6],
              pointRadius: 6,
              pointHoverRadius: 8,
              borderWidth: 3,
              tension: 0
            }
          ]
        : []),

      ...(forecast
        ? [
            {
              label: 'Сумма ваших баллов',
              data: applicantChartValues,
              borderColor: applicantLineColor,
              backgroundColor: applicantLineColor,
              pointRadius: 0,
              borderWidth: 3,
              tension: 0
            }
          ]
        : [])
    ]
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom'
      },
      title: {
        display: true,
        text: 'Динамика проходных баллов',
        font: {
          size: 18
        }
      }
    },
    scales: {
      y: {
        beginAtZero: false,
        title: {
          display: true,
          text: 'Баллы'
        }
      }
    }
  }

  return (
    <div id="predict">
      <div className="welcome">
        <h2>Добро пожаловать!</h2>
        <p>
          Планируете поступать в Кубанский государственный университет?
        </p>
        <p>
          Наша информационная система поможет вам сориентироваться
          при выборе направления подготовки и оценить проходные баллы.
        </p>
        <h3>Что вы можете узнать на сайте?</h3>
        <ul>
          <li>Историю изменения проходных баллов за прошлые годы.</li>
          <li>Прогноз проходного балла на 2027 год.</li>
          <li>
            Сравнение ваших результатов ЕГЭ с историческими
            и прогнозируемыми значениями.
          </li>
        </ul>
        <p>
          Для получения результата выберите интересующее направление
          подготовки и введите свои результаты ЕГЭ.
        </p>
      </div>
      <h2>Оценка поступления и сравнение проходных баллов</h2>
        <label>Направление подготовки</label>
        <div className="direction-dropdown">
          <button
            type="button"
            className="direction-dropdown__trigger"
            onClick={(event) => {
              if (!isDirectionOpen) {
                const rect = event.currentTarget.getBoundingClientRect()
                const spaceBelow = window.innerHeight - rect.bottom
                const spaceAbove = rect.top
                setOpenUp(spaceBelow < 350 && spaceAbove > spaceBelow)
              }
              setIsDirectionOpen(!isDirectionOpen)
            }}
          >
            {direction
              ? (() => {
                  const selected = directions.find(
                    (item) => `${item.code}|${item.name}` === direction
                  )
                  return selected
                    ? `${selected.code} — ${selected.name}`
                    : 'Выберите направление'
                })()
              : 'Выберите направление'}

            <span>{isDirectionOpen ? '▲' : '▼'}</span>
          </button>

          {isDirectionOpen && (
            <div
              className={`direction-dropdown__menu ${openUp ? 'open-up' : ''}`}
            >

              {Object.entries(
                directions.reduce((groups, item) => {
                  const faculty = item.faculty || 'Факультет не указан'

                  if (!groups[faculty]) {
                    groups[faculty] = []
                  }

                  groups[faculty].push(item)

                  return groups
                }, {})
              ).map(([faculty, items]) => (
                <div key={faculty}>

                  <div className="direction-dropdown__faculty">
                    ──── {faculty} ────
                  </div>

                  {items.map((item) => {
                    const key = `${item.code}|${item.name}`

                    return (
                      <button
                        type="button"
                        key={key}
                        className="direction-dropdown__option"
                        onClick={() => {
                          setDirection(key)
                          setScores({})
                          setOptionalSubject('')
                          setShowErrors(false)
                          setShowResult(false)
                          setIsDirectionOpen(false)
                        }}
                      >
                        {item.code} — {item.name}
                      </button>
                    )
                  })}

                </div>
              ))}

            </div>
          )}
        </div>

      {showErrors && !direction && (
        <p className="error">
          Выберите направление подготовки.
        </p>
      )}

      {selectedDirection && !hasSubjectData && (
        <div className="subject-message">
          {directionSubjects?.status === 'no_data' && (
            <p>
              Для этого направления пока отсутствуют данные
              о вступительных испытаниях.
            </p>
          )}

          {directionSubjects?.status === 'pending' && (
            <p>
              Информация о вступительных испытаниях для этого
              направления уточняется. Ввод баллов пока недоступен.
            </p>
          )}

          {directionSubjects?.status === 'not_applicable' && (
            <p>
              Для этого направления ввод результатов ЕГЭ
              в системе не предусмотрен.
            </p>
          )}

          {directionSubjects?.status === 'manual_required' && (
            <p>
              Список вступительных испытаний для этого направления
              пока не подтверждён.
            </p>
          )}

          {!directionSubjects && (
            <p>
              Информация о вступительных испытаниях для этого
              направления отсутствует.
            </p>
          )}
        </div>
      )}

      {hasSubjectData && (
        <div className="exam-fields">
            <h3>Введите результаты ЕГЭ, необходимые для выбранного направления</h3>

          {requiredSubjects.map((subject) => (
            <div className="form-group" key={subject}>
              <label>{subject}</label>

              <input
                type="number"
                min="0"
                max="100"
                value={scores[subject] ?? ''}
                onChange={(event) =>
                  handleScoreChange(subject, event.target.value)
                }
                placeholder="Введите балл"
              />

              {showErrors && checkScore(scores[subject]) && (
                <p className="error">
                  {checkScore(scores[subject])}
                </p>
              )}
            </div>
          ))}

          {choiceSubjects.length > 0 && (
            <div className="form-group">
              <label>Предмет по выбору</label>

              <select
                value={optionalSubject}
                onChange={(event) => {
                  setOptionalSubject(event.target.value)
                  setShowResult(false)
                }}
              >
                <option value="">Выберите предмет</option>

                {choiceSubjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>

              {showErrors && !optionalSubject && (
                <p className="error">
                  Выберите предмет по выбору.
                </p>
              )}
            </div>
          )}

          {optionalSubject && (
            <div className="form-group">
              <label>{optionalSubject}</label>

              <input
                type="number"
                min="0"
                max="100"
                value={scores[optionalSubject] ?? ''}
                onChange={(event) =>
                  handleScoreChange(optionalSubject, event.target.value)
                }
                placeholder="Введите балл"
              />

              {showErrors && checkScore(scores[optionalSubject]) && (
                <p className="error">
                  {checkScore(scores[optionalSubject])}
                </p>
              )}
            </div>
          )}

          <button onClick={handleSubmit}>
            Построить прогноз
          </button>
        </div>
      )}

      {showResult && (
        <div className="result">
          <p className="result-description" ref={chartRef}>
            Ниже вы можете посмотреть проходные баллы по выбранному
            направлению за прошлые года и за наступающий год,
            оценив свои шансы на поступление.
          </p>
          <h3>Исторические проходные баллы</h3>
          <table className="history-table">
            <thead>
              <tr>
                <th>Год</th>
                <th>Проходной балл</th>
              </tr>
            </thead>
            <tbody>
              {directionHistory.map((item) => (
                <tr key={item.year}>
                  <td>{item.year}</td>
                  <td>{item.passing_score}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="chart-container">
            <Line data={chartData} options={chartOptions} />
          </div>

          <div className="applicant-result">
            <h3>
              Результат сравнения суммы ваших баллов и ожидаемых
              проходных баллов
            </h3>

            <div className="applicant-scores">
              <p>
                Сумма ваших баллов: <strong>{applicantScore}</strong>
              </p>

              {forecast ? (
                <p>
                  Прогнозируемый проходной балл:
                  <strong> {forecastScore}</strong>
                </p>
              ) : (
                <p>
                  Прогнозируемый проходной балл: отсутствует
                </p>
              )}
            </div>

            {forecast && (
              <p
                className={
                  applicantScore >= forecastScore
                    ? 'comparison-success'
                    : 'comparison-warning'
                }
              >
                {applicantScore >= forecastScore
                  ? 'Сумма баллов выше ожидаемого проходного балла'
                  : 'Сумма баллов ниже ожидаемого проходного балла'}
              </p>
            )}

          </div>

        </div>
      )}
    </div>
  )
}

function App() {
  return (
    <div className="app">
      <Header />

      <main>
        <ExamForm />
      </main>

      <Footer />
    </div>
  )
}

export default App
