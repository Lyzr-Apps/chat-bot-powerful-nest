'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import {
  FiSend,
  FiPlus,
  FiMoon,
  FiSun,
  FiCopy,
  FiRefresh,
  FiMenu,
  FiX,
  FiSearch,
  FiTrash2,
  FiLoader,
} from 'react-icons/fi'

const CHAT_AGENT_ID = '69452a7678787390cded7e9a'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  suggestions?: string[]
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
}

interface AgentResponse {
  status: 'success' | 'error'
  result: {
    response: string
    action_taken?: string
    data?: Record<string, unknown>
    suggestions?: string[]
  }
  metadata: {
    agent_name: string
    timestamp: string
  }
}

const SUGGESTED_PROMPTS = [
  'What is the purpose of a knowledge base?',
  'How can I organize my documents effectively?',
  'What are best practices for managing information?',
  'How do I search through my knowledge base?',
]

const SAMPLE_CONVERSATIONS: Conversation[] = [
  {
    id: '1',
    title: 'Getting Started with Knowledge Base',
    messages: [
      {
        id: 'm1',
        role: 'user',
        content: 'What is a knowledge base?',
        timestamp: new Date(Date.now() - 86400000),
      },
      {
        id: 'm2',
        role: 'assistant',
        content:
          'A knowledge base is a centralized repository of information and documentation. It typically contains articles, FAQs, guides, and other resources organized for easy search and retrieval.',
        timestamp: new Date(Date.now() - 86390000),
      },
    ],
    createdAt: new Date(Date.now() - 86400000),
    updatedAt: new Date(Date.now() - 86390000),
  },
  {
    id: '2',
    title: 'Document Organization Tips',
    messages: [
      {
        id: 'm3',
        role: 'user',
        content: 'How should I organize my documents?',
        timestamp: new Date(Date.now() - 43200000),
      },
      {
        id: 'm4',
        role: 'assistant',
        content:
          'Effective document organization involves: 1) Using clear naming conventions, 2) Creating logical folder hierarchies, 3) Adding relevant tags and categories, 4) Maintaining consistent formatting, and 5) Regular updates and reviews.',
        timestamp: new Date(Date.now() - 43190000),
      },
    ],
    createdAt: new Date(Date.now() - 43200000),
    updatedAt: new Date(Date.now() - 43190000),
  },
  {
    id: '3',
    title: 'Search Best Practices',
    messages: [
      {
        id: 'm5',
        role: 'user',
        content: 'What are some effective search strategies?',
        timestamp: new Date(Date.now() - 7200000),
      },
    ],
    createdAt: new Date(Date.now() - 7200000),
    updatedAt: new Date(Date.now() - 7200000),
  },
]

function Header({
  isDarkMode,
  onToggleTheme,
  onNewChat,
  sidebarOpen,
  onToggleSidebar,
}: {
  isDarkMode: boolean
  onToggleTheme: () => void
  onNewChat: () => void
  sidebarOpen: boolean
  onToggleSidebar: () => void
}) {
  return (
    <header
      className={`${
        isDarkMode
          ? 'bg-gray-800 border-gray-700'
          : 'bg-white border-gray-200'
      } border-b sticky top-0 z-30`}
    >
      <div className="flex items-center justify-between h-16 px-4 md:px-6">
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleSidebar}
            className={`md:hidden p-2 rounded-lg hover:${
              isDarkMode ? 'bg-gray-700' : 'bg-gray-100'
            } transition-colors`}
          >
            {sidebarOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center`}
            >
              <span className="text-white font-bold text-lg">KB</span>
            </div>
            <h1 className={`text-xl font-bold hidden sm:block ${
              isDarkMode ? 'text-white' : 'text-gray-900'
            }`}>
              Knowledge Base
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={onNewChat}
            variant="outline"
            size="sm"
            className={`gap-2 hidden sm:flex ${
              isDarkMode
                ? 'border-gray-600 hover:bg-gray-700 text-white'
                : 'border-gray-300 hover:bg-gray-50'
            }`}
          >
            <FiPlus size={16} />
            New Chat
          </Button>
          <Button
            onClick={onToggleTheme}
            variant="ghost"
            size="sm"
            className={`p-2 ${
              isDarkMode
                ? 'hover:bg-gray-700 text-gray-300'
                : 'hover:bg-gray-100'
            }`}
          >
            {isDarkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
          </Button>
        </div>
      </div>
    </header>
  )
}

function Sidebar({
  isDarkMode,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  isOpen,
  onClose,
  onNewChat,
}: {
  isDarkMode: boolean
  conversations: Conversation[]
  activeConversationId: string | null
  onSelectConversation: (id: string) => void
  onDeleteConversation: (id: string) => void
  isOpen: boolean
  onClose: () => void
  onNewChat: () => void
}) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getRelativeTime = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed md:relative w-64 h-screen md:h-auto flex flex-col transform transition-transform md:translate-x-0 z-20 ${
          isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-gray-50 border-gray-200'
        } border-r ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="p-4 border-b border-gray-700">
          <Button
            onClick={() => {
              onNewChat()
              onClose()
            }}
            className="w-full bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white gap-2 mb-4"
          >
            <FiPlus size={16} />
            New Chat
          </Button>

          <div className="relative">
            <FiSearch
              className="absolute left-3 top-3 text-gray-400"
              size={16}
            />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`pl-10 h-9 text-sm ${
                isDarkMode
                  ? 'bg-gray-800 border-gray-700 text-white placeholder:text-gray-500'
                  : 'bg-white border-gray-300'
              }`}
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-2">
            {filteredConversations.length === 0 ? (
              <p
                className={`text-sm py-4 text-center ${
                  isDarkMode ? 'text-gray-500' : 'text-gray-400'
                }`}
              >
                No conversations found
              </p>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group p-3 rounded-lg cursor-pointer transition-colors ${
                    activeConversationId === conv.id
                      ? isDarkMode
                        ? 'bg-gray-700'
                        : 'bg-indigo-100'
                      : isDarkMode
                        ? 'hover:bg-gray-800'
                        : 'hover:bg-gray-100'
                  }`}
                >
                  <div
                    onClick={() => {
                      onSelectConversation(conv.id)
                      onClose()
                    }}
                    className="mb-1"
                  >
                    <p
                      className={`font-medium text-sm line-clamp-2 ${
                        isDarkMode ? 'text-white' : 'text-gray-900'
                      }`}
                    >
                      {conv.title}
                    </p>
                    <p
                      className={`text-xs mt-1 ${
                        isDarkMode ? 'text-gray-400' : 'text-gray-500'
                      }`}
                    >
                      {getRelativeTime(conv.updatedAt)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteConversation(conv.id)
                    }}
                    className={`hidden group-hover:block p-1.5 rounded hover:${
                      isDarkMode
                        ? 'bg-gray-600 text-red-400'
                        : 'bg-gray-200 text-red-600'
                    } transition-colors ml-auto`}
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </aside>
    </>
  )
}

function MessageBubble({
  message,
  isDarkMode,
  onCopy,
  onRegenerate,
}: {
  message: Message
  isDarkMode: boolean
  onCopy: (content: string) => void
  onRegenerate: () => void
}) {
  const [showTimestamp, setShowTimestamp] = useState(false)
  const [showActions, setShowActions] = useState(false)

  const isUser = message.role === 'user'

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} group mb-4`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="flex gap-3 max-w-[70%] items-start">
        {!isUser && (
          <Avatar className="h-8 w-8 flex-shrink-0 mt-1">
            <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-blue-600 text-white text-xs font-bold">
              AI
            </AvatarFallback>
          </Avatar>
        )}

        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div
            className={`px-4 py-2 rounded-lg break-words ${
              isUser
                ? 'bg-gradient-to-r from-indigo-500 to-blue-600 text-white rounded-br-none'
                : isDarkMode
                  ? 'bg-gray-800 text-gray-100'
                  : 'bg-gray-100 text-gray-900'
            }`}
            onMouseEnter={() => setShowTimestamp(true)}
            onMouseLeave={() => setShowTimestamp(false)}
          >
            <p className="text-sm leading-relaxed">{message.content}</p>

            {showTimestamp && (
              <p
                className={`text-xs mt-1 ${
                  isUser ? 'text-blue-100' : isDarkMode ? 'text-gray-400' : 'text-gray-500'
                }`}
              >
                {message.timestamp.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            )}
          </div>

          {showActions && (
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => onCopy(message.content)}
                className={`p-1.5 rounded text-xs flex items-center gap-1 ${
                  isDarkMode
                    ? 'hover:bg-gray-700 text-gray-400 hover:text-gray-300'
                    : 'hover:bg-gray-200 text-gray-600'
                } transition-colors`}
              >
                <FiCopy size={14} />
              </button>
              {!isUser && (
                <button
                  onClick={onRegenerate}
                  className={`p-1.5 rounded text-xs flex items-center gap-1 ${
                    isDarkMode
                      ? 'hover:bg-gray-700 text-gray-400 hover:text-gray-300'
                      : 'hover:bg-gray-200 text-gray-600'
                  } transition-colors`}
                >
                  <FiRefresh size={14} />
                </button>
              )}
            </div>
          )}
        </div>

        {isUser && (
          <Avatar className="h-8 w-8 flex-shrink-0 mt-1">
            <AvatarFallback className="bg-gray-400 text-white text-xs font-bold">
              U
            </AvatarFallback>
          </Avatar>
        )}
      </div>
    </div>
  )
}

function TypingIndicator({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-blue-600 text-white text-xs font-bold">
          AI
        </AvatarFallback>
      </Avatar>
      <div
        className={`px-4 py-2 rounded-lg ${
          isDarkMode ? 'bg-gray-800' : 'bg-gray-100'
        }`}
      >
        <div className="flex gap-1">
          <div className={`w-2 h-2 rounded-full bg-gray-500 animate-bounce`} />
          <div
            className={`w-2 h-2 rounded-full bg-gray-500 animate-bounce`}
            style={{ animationDelay: '0.1s' }}
          />
          <div
            className={`w-2 h-2 rounded-full bg-gray-500 animate-bounce`}
            style={{ animationDelay: '0.2s' }}
          />
        </div>
      </div>
    </div>
  )
}

function WelcomeScreen({
  isDarkMode,
  onSuggestedPrompt,
}: {
  isDarkMode: boolean
  onSuggestedPrompt: (prompt: string) => void
}) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[500px] text-center px-4">
      <div
        className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center mb-6`}
      >
        <span className="text-3xl font-bold text-white">KB</span>
      </div>

      <h1
        className={`text-3xl md:text-4xl font-bold mb-3 ${
          isDarkMode ? 'text-white' : 'text-gray-900'
        }`}
      >
        Welcome to Knowledge Base
      </h1>

      <p
        className={`text-lg mb-8 max-w-md ${
          isDarkMode ? 'text-gray-400' : 'text-gray-600'
        }`}
      >
        Your AI-powered assistant for exploring and learning from your knowledge base
      </p>

      <div className="space-y-3 max-w-2xl w-full">
        <p
          className={`text-sm font-semibold mb-4 ${
            isDarkMode ? 'text-gray-400' : 'text-gray-600'
          }`}
        >
          Try asking about:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SUGGESTED_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => onSuggestedPrompt(prompt)}
              className={`p-4 rounded-lg border-2 transition-all hover:scale-105 ${
                isDarkMode
                  ? 'border-gray-700 hover:border-indigo-500 text-gray-300 hover:bg-gray-800'
                  : 'border-gray-300 hover:border-indigo-500 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <p className="text-sm font-medium">{prompt}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function InputArea({
  isDarkMode,
  onSendMessage,
  isLoading,
}: {
  isDarkMode: boolean
  onSendMessage: (message: string) => void
  isLoading: boolean
}) {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (input.trim()) {
        onSendMessage(input)
        setInput('')
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto'
        }
      }
    }
  }

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      const newHeight = Math.min(textareaRef.current.scrollHeight, 128)
      textareaRef.current.style.height = newHeight + 'px'
    }
  }

  return (
    <div
      className={`border-t ${
        isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      } p-4 md:p-6`}
    >
      <div className="flex gap-3 max-w-4xl mx-auto">
        <div className="flex-1">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your knowledge base... (Shift+Enter for new line)"
            className={`resize-none min-h-12 max-h-32 ${
              isDarkMode
                ? 'bg-gray-700 border-gray-600 text-white placeholder:text-gray-400'
                : 'bg-gray-50 border-gray-300'
            }`}
            disabled={isLoading}
          />
        </div>
        <Button
          onClick={() => {
            if (input.trim()) {
              onSendMessage(input)
              setInput('')
              if (textareaRef.current) {
                textareaRef.current.style.height = 'auto'
              }
            }
          }}
          disabled={!input.trim() || isLoading}
          className="bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white h-12 px-4"
        >
          {isLoading ? (
            <FiLoader className="animate-spin" size={20} />
          ) : (
            <FiSend size={20} />
          )}
        </Button>
      </div>
    </div>
  )
}

function ChatWindow({
  isDarkMode,
  messages,
  isLoading,
  onCopyMessage,
  onRegenerateMessage,
}: {
  isDarkMode: boolean
  messages: Message[]
  isLoading: boolean
  onCopyMessage: (content: string) => void
  onRegenerateMessage: () => void
}) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  return (
    <ScrollArea className="flex-1 flex flex-col">
      <div
        ref={scrollAreaRef}
        className={`p-4 md:p-6 flex flex-col min-h-full ${
          isDarkMode ? 'bg-gray-900' : 'bg-white'
        }`}
      >
        {messages.length === 0 ? (
          <WelcomeScreen
            isDarkMode={isDarkMode}
            onSuggestedPrompt={(prompt) => {
              const event = new CustomEvent('suggestedPrompt', { detail: prompt })
              window.dispatchEvent(event)
            }}
          />
        ) : (
          <>
            <div className="flex-1">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isDarkMode={isDarkMode}
                  onCopy={onCopyMessage}
                  onRegenerate={onRegenerateMessage}
                />
              ))}
            </div>
            {isLoading && <TypingIndicator isDarkMode={isDarkMode} />}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>
    </ScrollArea>
  )
}

export default function HomePage() {
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [conversations, setConversations] = useState<Conversation[]>(SAMPLE_CONVERSATIONS)
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const suggestedPromptRef = useRef<string | null>(null)

  const currentConversation =
    conversations.find((c) => c.id === activeConversationId) || null
  const currentMessages = currentConversation?.messages || []

  const generateId = () => Math.random().toString(36).substring(2, 11)

  const sendMessage = useCallback(async (userMessage: string) => {
    setIsLoading(true)
    const newUserMessage: Message = {
      id: generateId(),
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    }

    setConversations((prevConversations) => {
      const updatedConversations = prevConversations.map((conv) => {
        if (conv.id === activeConversationId) {
          return {
            ...conv,
            messages: [...conv.messages, newUserMessage],
            updatedAt: new Date(),
          }
        }
        return conv
      })
      return updatedConversations
    })

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: CHAT_AGENT_ID,
          message: userMessage,
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const agentResponse = data.response as AgentResponse
        const assistantMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content: agentResponse.result.response,
          timestamp: new Date(),
          suggestions: agentResponse.result.suggestions,
        }

        setConversations((prevConversations) => {
          const updatedConversations = prevConversations.map((conv) => {
            if (conv.id === activeConversationId) {
              return {
                ...conv,
                messages: [...conv.messages, assistantMessage],
                updatedAt: new Date(),
              }
            }
            return conv
          })
          return updatedConversations
        })
      } else {
        const errorMessage: Message = {
          id: generateId(),
          role: 'assistant',
          content:
            'Sorry, I encountered an error processing your request. Please try again.',
          timestamp: new Date(),
        }

        setConversations((prevConversations) => {
          const updatedConversations = prevConversations.map((conv) => {
            if (conv.id === activeConversationId) {
              return {
                ...conv,
                messages: [...conv.messages, errorMessage],
                updatedAt: new Date(),
              }
            }
            return conv
          })
          return updatedConversations
        })
      }
    } catch (error) {
      const errorMessage: Message = {
        id: generateId(),
        role: 'assistant',
        content:
          'Sorry, I encountered a network error. Please check your connection and try again.',
        timestamp: new Date(),
      }

      setConversations((prevConversations) => {
        const updatedConversations = prevConversations.map((conv) => {
          if (conv.id === activeConversationId) {
            return {
              ...conv,
              messages: [...conv.messages, errorMessage],
              updatedAt: new Date(),
            }
          }
          return conv
        })
        return updatedConversations
      })
    } finally {
      setIsLoading(false)
    }
  }, [activeConversationId])

  const handleNewChat = () => {
    const newConversation: Conversation = {
      id: generateId(),
      title: 'New Conversation',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    setConversations((prev) => [newConversation, ...prev])
    setActiveConversationId(newConversation.id)
    setSidebarOpen(false)
  }

  const handleSelectConversation = (id: string) => {
    setActiveConversationId(id)
  }

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id))
    if (activeConversationId === id) {
      setActiveConversationId(null)
    }
  }

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content)
  }

  const handleRegenerateMessage = async () => {
    if (!currentConversation || currentMessages.length === 0) return

    const lastUserMessage = [...currentMessages]
      .reverse()
      .find((m) => m.role === 'user')

    if (!lastUserMessage) return

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id === activeConversationId) {
          return {
            ...conv,
            messages: conv.messages.filter(
              (m) => m.id !== currentMessages[currentMessages.length - 1].id
            ),
          }
        }
        return conv
      })
    )

    await sendMessage(lastUserMessage.content)
  }

  useEffect(() => {
    const handleSuggestedPrompt = (event: Event) => {
      const customEvent = event as CustomEvent<string>
      suggestedPromptRef.current = customEvent.detail
    }

    window.addEventListener('suggestedPrompt', handleSuggestedPrompt)
    return () => window.removeEventListener('suggestedPrompt', handleSuggestedPrompt)
  }, [])

  useEffect(() => {
    if (suggestedPromptRef.current && activeConversationId) {
      sendMessage(suggestedPromptRef.current)
      suggestedPromptRef.current = null
    }
  }, [activeConversationId, sendMessage])

  if (!activeConversationId && conversations.length > 0) {
    setActiveConversationId(conversations[0].id)
  }

  return (
    <div
      className={`h-screen flex flex-col ${
        isDarkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'
      }`}
    >
      <Header
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode(!isDarkMode)}
        onNewChat={handleNewChat}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          isDarkMode={isDarkMode}
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelectConversation={handleSelectConversation}
          onDeleteConversation={handleDeleteConversation}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNewChat={handleNewChat}
        />

        <div className="flex-1 flex flex-col">
          {activeConversationId ? (
            <>
              <ChatWindow
                isDarkMode={isDarkMode}
                messages={currentMessages}
                isLoading={isLoading}
                onCopyMessage={handleCopyMessage}
                onRegenerateMessage={handleRegenerateMessage}
              />
              <InputArea
                isDarkMode={isDarkMode}
                onSendMessage={sendMessage}
                isLoading={isLoading}
              />
            </>
          ) : (
            <div
              className={`flex-1 flex items-center justify-center ${
                isDarkMode ? 'bg-gray-900' : 'bg-white'
              }`}
            >
              <div className="text-center">
                <p
                  className={`text-lg ${
                    isDarkMode ? 'text-gray-400' : 'text-gray-600'
                  }`}
                >
                  No conversations available. Create a new chat to get started.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
