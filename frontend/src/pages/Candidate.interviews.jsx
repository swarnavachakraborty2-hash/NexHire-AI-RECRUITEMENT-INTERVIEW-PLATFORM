import React from 'react'
import { useEffect } from 'react'
import { useState } from 'react'
import { asyncHandler } from '../api/axios'
import { useNavigate } from 'react-router-dom'

function CandidateInterviews() {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()


  useEffect(() => {
    const isMounted = true

    const fetchInterviews = async () => {
      try {
        await asyncHandler(async () => {
          const res = await api.get("/interview/get-all-jobs-interviews")
          if (isMounted && res?.data?.data) {
            setInterviews(res.data.data)
          }
        })
      } catch (error) {
        isMounted && setInterviews([])
        console.log("could not fetch interviews", error)
      }
      finally {
        isMounted && setLoading(false)
      }
    }

    fetchInterviews()

    return () => {
      isMounted = false
    }
  }, [])


  return (
    <div>Candidate.Interviews</div>
  )
}

export default CandidateInterviews