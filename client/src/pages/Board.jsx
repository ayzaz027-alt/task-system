import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { boardsAPI } from '../services/api';
import socketService from '../services/socket';

export default function Board() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBoard();
    socketService.joinBoard(id);

    // Listen to real-time updates
    socketService.onListCreated((list) => {
      setBoard((prev) => ({
        ...prev,
        lists: [...prev.lists, list],
      }));
    });

    socketService.onCardCreated((card) => {
      setBoard((prev) => ({
        ...prev,
        lists: prev.lists.map((list) =>
          list.id === card.list_id
            ? { ...list, cards: [...list.cards, card] }
            : list
        ),
      }));
    });

    return () => {
      socketService.leaveBoard(id);
      socketService.off('list-created');
      socketService.off('card-created');
    };
  }, [id]);

  const fetchBoard = async () => {
    try {
      const response = await boardsAPI.getById(id);
      setBoard(response.data.board);
    } catch (error) {
      console.error('Error fetching board:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Board not found</h2>
          <button onClick={() => navigate('/dashboard')} className="btn btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: board.background_color || '#0079bf' }}
    >
      {/* Header */}
      <header className="bg-black bg-opacity-20 text-white">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="hover:bg-white hover:bg-opacity-20 p-2 rounded transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <h1 className="text-xl font-bold">{board.title}</h1>
          </div>
          <div className="flex items-center space-x-2">
            {/* Add board members here */}
          </div>
        </div>
      </header>

      {/* Board Content */}
      <main className="p-4 overflow-x-auto">
        <div className="flex space-x-4 min-h-[calc(100vh-80px)]">
          {/* Lists */}
          {board.lists?.map((list) => (
            <div key={list.id} className="flex-shrink-0 w-72">
              <div className="bg-grey-light rounded-lg p-3">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-800">{list.title}</h3>
                  <button className="text-gray-600 hover:text-gray-800">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </button>
                </div>

                {/* Cards */}
                <div className="space-y-2">
                  {list.cards?.map((card) => (
                    <div
                      key={card.id}
                      className="bg-white rounded shadow-sm p-3 cursor-pointer hover:shadow-md transition-shadow"
                    >
                      <p className="text-gray-800">{card.title}</p>
                      {card.labels?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {card.labels.map((label) => (
                            <span
                              key={label.id}
                              className="px-2 py-1 rounded text-xs text-white"
                              style={{ backgroundColor: label.color }}
                            >
                              {label.name}
                            </span>
                          ))}
                        </div>
                      )}
                      {card.due_date && (
                        <div className="text-xs text-gray-600 mt-2">
                          Due: {new Date(card.due_date).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add Card Button */}
                <button className="w-full mt-2 px-3 py-2 text-left text-gray-600 hover:bg-white hover:bg-opacity-50 rounded transition-colors">
                  + Add a card
                </button>
              </div>
            </div>
          ))}

          {/* Add List Button */}
          <div className="flex-shrink-0 w-72">
            <button className="w-full bg-white bg-opacity-30 hover:bg-opacity-40 rounded-lg p-3 text-white font-semibold transition-colors">
              + Add another list
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
